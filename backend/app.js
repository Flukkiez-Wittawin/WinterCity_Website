/* =========================================================
   WinterCity_Website backend – Discord • Steam • Omise  (full file)
   ========================================================= */
require('dotenv/config');
const express = require('express');
const fetch = require('node-fetch');
const path = require('path');
const session = require('express-session');
const passport = require('passport');
const SteamStr = require('passport-steam').Strategy;
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
/* models -------------------------------------------------- */
const { sequelize, User, Wallet, Purchase, Item, OwnedItem, Transaction } = require('./models');

/* env ----------------------------------------------------- */
const {
  PORT = 3000,
  DISCORD_CLIENT_ID,
  DISCORD_CLIENT_SECRET,
  STEAM_API_KEY,
  FRONTEND_URL = 'http://127.0.0.1:3000',
  JWT_SECRET = 'wintercity_website_jwt_secret',
  OMISE_PUBLIC_KEY,
  OMISE_SECRET_KEY,
} = process.env;

/* Omise SDK ----------------------------------------------- */
const omise = require('omise')({
  publicKey: OMISE_PUBLIC_KEY,
  secretKey: OMISE_SECRET_KEY,
});

/* express -------------------------------------------------- */
const app = express();
app.use(express.json());
app.use('/', express.static(path.join(__dirname, '..', 'frontend')));

/* Steam session ------------------------------------------- */
app.use(session({
  secret: 'wintercity_website_session',
  resave: false,
  saveUninitialized: false,
}));
app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((u, d) => d(null, u));
passport.deserializeUser((o, d) => d(null, o));

/* helpers -------------------------------------------------- */
const signJWT = (uid) => jwt.sign({ uid }, JWT_SECRET, { expiresIn: '1h' });
const ONE_DAY_S = 24 * 60 * 60;

/* ╔═ 1. Discord OAuth → JWT ════════════════════════════════ */
app.post('/auth/discord', async (req, res) => {
  try {
    /* 1-a exchange code */
    const tok = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: DISCORD_CLIENT_ID,
        client_secret: DISCORD_CLIENT_SECRET,
        code: req.body.code,
        grant_type: 'authorization_code',
        redirect_uri: FRONTEND_URL,
        scope: 'identify',
      }).toString(),
    }).then(r => r.json());
    if (tok.error) return res.status(400).json(tok);

    /* 1-b profile */
    const me = await fetch('https://discord.com/api/users/@me', {
      headers: { authorization: `Bearer ${tok.access_token}` },
    }).then(r => r.json());

    const avatar =
      me.avatar
        ? `https://cdn.discordapp.com/avatars/${me.id}/${me.avatar}.png`
        : `https://cdn.discordapp.com/embed/avatars/${Number(me.id) % 5}.png`;

    /* 1-c upsert */
    let user = await User.findOne({ where: { discord_id: me.id } });
    if (!user) {
      user = await User.create({ discord_id: me.id, username: me.username, avatar_url: avatar });
      await Wallet.create({ user_id: user.id, balance: 0 });
    } else if (user.avatar_url !== avatar) {
      user.avatar_url = avatar; await user.save();
    }
    res.json({ token: signJWT(user.id) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'discord_auth_failed' });
  }
});

/* ╔═ 2. Steam OpenID → JWT ═════════════════════════════════ */
passport.use(new SteamStr({
  returnURL: `${FRONTEND_URL}/auth/steam/return`,
  realm: FRONTEND_URL,
  apiKey: STEAM_API_KEY,
}, async (identifier, profile, done) => {
  try {
    const steam_id = profile.id;
    const username = profile.displayName;
    const avatar_url = profile.photos?.[2]?.value || null;

    let user = await User.findOne({ where: { steam_id } });
    if (!user) {
      user = await User.create({ steam_id, username, avatar_url });
      await Wallet.create({ user_id: user.id, balance: 0 });
    } else {
      let changed = false;
      if (user.username !== username) { user.username = username; changed = true; }
      if (avatar_url && user.avatar_url !== avatar_url) { user.avatar_url = avatar_url; changed = true; }
      if (changed) await user.save();
    }
    done(null, { id: user.id });
  } catch (e) { done(e); }
}));

app.get('/auth/steam', passport.authenticate('steam'));
app.get('/auth/steam/return',
  passport.authenticate('steam', { failureRedirect: '/' }),
  (req, res) => res.redirect(`${FRONTEND_URL}?token=${signJWT(req.user.id)}`));

/* ╔═ JWT guard ═════════════════════════════════════════════ */
const verifyJWT = (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').split(' ')[1];
    const { uid } = jwt.verify(token, JWT_SECRET);
    req.uid = uid;
    return next();
  } catch { return res.status(401).json({ error: 'invalid_or_missing_token' }); }
};

/* ╔═ Helper – credit once & recorder ═══════════════════════ */
async function creditOnce(uid, ch) {
  if (!ch.paid) return;

  const done = await Purchase.findOne({ where: { ref: ch.id } });
  if (done) return;

  const wallet = await Wallet.findOne({ where: { user_id: uid } });
  const pts = Number(ch.metadata?.points) || ch.amount / 100;
  wallet.balance += Math.round(pts);
  await wallet.save();

  await Purchase.create({
    user_id: uid,
    amount: Math.round(pts),
    ref: ch.id,
  });
}

async function syncPendingPayments(uid) {
  const user = await User.findByPk(uid);
  if (!user) return;

  // Sync only transactions recorded in our local database that are still pending
  const pendingTxns = await Transaction.findAll({
    where: {
      user_id: uid,
      status: 'pending'
    }
  });

  for (const txn of pendingTxns) {
    try {
      const ch = await omise.charges.retrieve(txn.omise_transaction_id);
      if (ch.paid) {
        await creditOnce(uid, ch);
        txn.status = 'success';
        await txn.save();
      } else if (ch.status === 'failed' || ch.status === 'expired') {
        txn.status = ch.status;
        await txn.save();
      }
    } catch (e) {
      console.error(`Failed to retrieve Omise charge ${txn.omise_transaction_id}:`, e.message);
    }
  }
}

const lastSyncCache = new Map(); // uid -> timestamp

app.get('/p/getMe', verifyJWT, async (req, res) => {
  const now = Date.now();
  const lastSync = lastSyncCache.get(req.uid) || 0;

  if (now - lastSync > 30000) { // 30s throttle
    lastSyncCache.set(req.uid, now);
    syncPendingPayments(req.uid).catch(e => console.error('bg-sync-error', e));
  }

  const user = await User.findByPk(req.uid);
  if (!user) return res.status(404).json({ error: 'no_user' });

  const wallet = await Wallet.findOne({ where: { user_id: req.uid } });
  
  // Reconcile wallet balance based on actual purchase records to fix incorrect historical test credits
  const actualBalance = await Purchase.sum('amount', { where: { user_id: req.uid } }) || 0;
  if (wallet && wallet.balance !== actualBalance) {
    wallet.balance = actualBalance;
    await wallet.save();
  }

  res.json({
    id: user.id,
    username: user.username,
    avatar_url: user.avatar_url,
    points: wallet?.balance ?? 0,
    role: user.role,
  });
});

/* ╔═ Admin CRUD Item Management ════════════════════════════ */
const verifyAdmin = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.uid);
    if (user && user.role === 'ADMIN') {
      return next();
    }
    return res.status(403).json({ error: 'forbidden_requires_admin' });
  } catch {
    return res.status(500).json({ error: 'admin_check_failed' });
  }
};

// Create Item
app.post('/admin/items', verifyJWT, verifyAdmin, async (req, res) => {
  try {
    const { name, price, img_url } = req.body;
    if (!name || !price || !img_url) return res.status(400).json({ error: 'missing_fields' });
    const item = await Item.create({ name, price: Number(price), img_url });
    res.json(item);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Update Item
app.put('/admin/items/:id', verifyJWT, verifyAdmin, async (req, res) => {
  try {
    const { name, price, img_url } = req.body;
    const item = await Item.findByPk(req.params.id);
    if (!item) return res.status(404).json({ error: 'item_not_found' });
    if (name) item.name = name;
    if (price) item.price = Number(price);
    if (img_url) item.img_url = img_url;
    await item.save();
    res.json(item);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Delete Item
app.delete('/admin/items/:id', verifyJWT, verifyAdmin, async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.id);
    if (!item) return res.status(404).json({ error: 'item_not_found' });
    await item.destroy();
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* ╔═ 4. Omise PromptPay endpoints ══════════════════════════ */

/* 4-a  create charge */
app.post('/pay/qr', verifyJWT, async (req, res) => {
  const points = Number(req.body.amount);
  if (!points || points < 50) return res.status(400).json({ error: 'amount_min_50' });
  if (points > 150_000) return res.status(400).json({ error: 'amount_max_150k' });

  // random decimal between 0.50 and 0.99
  const rand = Math.floor(Math.random() * 50 + 50) / 100;
  const toPay = points + rand;

  try {
    const ch = await omise.charges.create({
      amount: Math.round(toPay * 100),
      currency: 'thb',
      description: `WinterCity_Website top-up: ${points} pts`,
      source: { type: 'promptpay' },
      metadata: { user_id: req.uid, points },
    });

    // Record the pending transaction locally
    await Transaction.create({
      user_id: req.uid,
      omise_transaction_id: ch.id,
      amount: points,
      status: 'pending'
    });

    const expires = ch.source.scannable_code.expires_at
      ?? Math.floor(Date.now() / 1000) + 20 * 60;
    res.json({
      qr: ch.source.scannable_code.image.download_uri,
      chargeId: ch.id,
      expiresAt: expires,
      amount: ch.amount / 100,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'omise_error' });
  }
});

/* 4-b  poll charge status */
app.get('/pay/status/:id', verifyJWT, async (req, res) => {
  try {
    const ch = await omise.charges.retrieve(req.params.id);
    if (ch.paid) {
      await creditOnce(req.uid, ch);
      // Update local transaction status to success
      await Transaction.update(
        { status: 'success' },
        { where: { omise_transaction_id: req.params.id } }
      );
      return res.json({ paid: true });
    }
    res.json({ paid: false, status: ch.status });
  } catch (e) {
    if (e.code === 'not_found') return res.status(404).json({ error: 'charge_not_found' });
    if (e.code === 'payment_pending') return res.json({ paid: false, status: 'pending' });
    console.error(e);
    res.status(500).json({ error: 'poll_failed' });
  }
});

/** GET  /shop/items  – public catalogue */
app.get('/shop/items', verifyJWT, async (req, res) => {
  try {
    const list = await Item.findAll({
      order: [['id', 'ASC']],
    });

    const itemsWithStats = await Promise.all(list.map(async (item) => {
      const totalSales = await OwnedItem.sum('qty', { where: { item_id: item.id } }) || 0;
      return {
        id: item.id,
        name: item.name,
        price: item.price,
        img_url: item.img_url,
        created_at: item.created_at,
        sales: totalSales,
      };
    }));

    res.json(itemsWithStats);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/** POST /shop/buy        body:{ item_id } */
app.post('/shop/buy', verifyJWT, async (req, res) => {
  const it = await Item.findByPk(req.body.item_id);
  if (!it) return res.status(404).json({ error: 'no_item' });

  const wallet = await Wallet.findOne({ where: { user_id: req.uid } });
  if (wallet.balance < it.price)
    return res.status(400).json({ error: 'not_enough_points' });

  /* 1. deduct */
  wallet.balance -= it.price;
  await wallet.save();
  const [owned, created] = await OwnedItem.findOrCreate({
    where: { user_id: req.uid, item_id: it.id },
    defaults: { qty: 1 }
  });
  if (!created) {          // already owned → +1
    owned.qty += 1;
    await owned.save();
  }

  /* 2. record purchase — unique ref each time */
  const ref = `item#${it.id}-${Date.now()}`;
  await Purchase.create({
    user_id: req.uid,
    amount: -it.price,
    ref,
    item_name: it.name
  });

  res.json({ ok: true, balance: wallet.balance });
});


/* ─── combined history (last 100 rows) ─────────── */
app.get('/p/history', verifyJWT, async (req, res) => {
  // ── optional query params ?from=2025-05-01&to=2025-05-31&kind=topup ──
  const { from, to, kind } = req.query;

  const where = { user_id: req.uid };

  if (from) where.created_at = { [Op.gte]: new Date(from) };
  if (to) {
    where.created_at = where.created_at || {};
    where.created_at[Op.lte] = new Date(to + ' 23:59:59');
  }

  if (kind === 'topup') where.amount = { [Op.gt]: 0 };
  if (kind === 'buy') where.amount = { [Op.lt]: 0 };

  const list = await Purchase.findAll({
    where,
    order: [['created_at', 'DESC']],
    limit: 500               // plenty for paging in UI
  });

  res.json(list);
});

app.get('/p/inventory', verifyJWT, async (req, res) => {
  const list = await OwnedItem.findAll({
    where: { user_id: req.uid },
    include: [{ model: Item, attributes: ['name', 'img_url', 'price'] }],
    order: [['id', 'ASC']]
  });
  res.json(list);
});

/* ╔═ start server ══════════════════════════════════════════ */
sequelize.sync({ alter: true }).then(() => {
  app.listen(PORT, () => console.log(`🚀 http://127.0.0.1:${PORT}`));
});
