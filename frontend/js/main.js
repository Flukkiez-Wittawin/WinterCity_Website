/* =================================
------------------------------------
	Game Warrior Template
	Version: 1.0
 ------------------------------------ 
 ====================================*/


'use strict';


$(window).on('load', function() {
	/*------------------
		Preloder
	--------------------*/
	$(".loader").fadeOut(); 
	$("#preloder").delay(400).fadeOut("slow");

});

(function($) {

	/*------------------
		Navigation
	--------------------*/
	$('.nav-switch').on('click', function(event) {
		$('.main-menu').slideToggle(400);
		event.preventDefault();
	});


	/*------------------
		Background Set
	--------------------*/
	$('.set-bg').each(function() {
		var bg = $(this).data('setbg');
		$(this).css('background-image', 'url(' + bg + ')');
	});


	/*------------------
		Hero Slider
	--------------------*/
	if ($('.hero-slider').length && typeof $.fn.owlCarousel === 'function') {
		$('.hero-slider').owlCarousel({
			loop: true,
			nav: false,
			dots: true,
			mouseDrag: false,
			animateOut: 'fadeOut',
			animateIn: 'fadeIn',
			items: 1,
			autoplay: true
		});
		var dot = $('.hero-slider .owl-dot');
		dot.each(function() {
			var index = $(this).index() + 1;
			if(index < 10){
				$(this).html('0').append(index);
				$(this).append('<span>.</span>');
			}else{
				$(this).html(index);
				$(this).append('<span>.</span>');
			}
		});
	}


	/*------------------
		News Ticker
	--------------------*/
	if ($('.news-ticker').length && typeof $.fn.marquee === 'function') {
		$('.news-ticker').marquee({
			duration: 10000,
			//gap in pixels between the tickers
			//gap: 200,
			delayBeforeStart: 0,
			direction: 'left',
			duplicated: true
		});
	}

})(jQuery);

/* ---------------------------------------------------------
   Winter City Snowflake & Particle Canvas Animation
   --------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  document.body.classList.add('winter-page-reveal');

  const canvas = document.createElement('canvas');
  canvas.id = 'snow-canvas';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  let width = canvas.width = window.innerWidth;
  let height = canvas.height = window.innerHeight;

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const particles = Array.from({ length: 45 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() * 2.8 + 0.8,
    d: Math.random() * 0.8 + 0.3,
    color: Math.random() > 0.4 ? '#0099ff' : '#ffffff',
    opacity: Math.random() * 0.6 + 0.2
  }));

  function draw() {
    ctx.clearRect(0, 0, width, height);
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.opacity;
      ctx.shadowBlur = 8;
      ctx.shadowColor = p.color;
      ctx.fill();

      p.y += p.d;
      p.x += Math.sin(p.y * 0.02) * 0.5;

      if (p.y > height) {
        p.y = -10;
        p.x = Math.random() * width;
      }
    });
    requestAnimationFrame(draw);
  }
  draw();

  /* Inject Background Watermark Logo shadow */
  const watermark = document.createElement('img');
  watermark.src = 'img/Logo_NoBG.png';
  watermark.className = 'bg-watermark';
  document.body.appendChild(watermark);

  /* Background Slideshow auto-cycle */
  const slides = document.querySelectorAll('.hero-slideshow .slide');
  if (slides.length > 1) {
    let currentSlide = 0;
    setInterval(() => {
      slides[currentSlide].classList.remove('active');
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.add('active');
    }, 6500);
  }
});


