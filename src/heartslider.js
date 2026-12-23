"use strict";
/* 
❤  Heartslider  ❤
❤ Version 3.6.2 ❤

=== Steps to Push New Version ===
1) Update changelog notes in this file and README.
2) `npm run release -- patch` bumps package.json, syncs version strings, builds, then prompts to publish to npm and push to GitHub. Use npm run release -- patch|minor|major to specify the type of version bump.
	or use `npm run release -- nochange` to skip version bump.
3) Respond to prompts to publish to npm and push to GitHub.

CDN link: https://www.jsdelivr.com/package/gh/austenhart/heartslider

=== Changelog ===
3.6.2 - New `goTo(index, { instant: true })` shows a slide at once with no fade. Fixed slideshows freezing for good after `goTo()` was called on the slide already showing. `pause()` now resets a fade in progress even when the slideshow is already paused, so `pause(); goTo(0); pause();` leaves it idle. `resume()` during a fade now takes its first step when the fade ends, instead of sitting still for a whole interval. A slideshow paused from code stays paused when the tab regains focus, mobile stacking ends or a video finishes. Refused steps are now logged in debug mode. Added regression tests (`test/regression.html`).
3.6.1 - Removed reduced animation setting — was more visually jarring than a normal animation. Rapid prev/next clicks, swipes and arrow keys are now queued instead of dropped, with each queued fade overlapping the one before it. Slides left over from an interrupted fade are now properly hidden. Progress indicators switch instantly during manual navigation. New `container` option to place the counter and progress indicators anywhere in the DOM.
3.6.0 - Major accessibility improvements. New counter feature, support for picture elements. Fixed small bugs.
3.5.7 - Fixed progress indicator gap.
3.5.6 - Fixed progressive loading bug.
3.5.5 - Created new release process for versioning and publishing.
3.5.4 - Added stackOnMobile and preload APIs, improved transition/manual-skip timing, fixed allowFullVideoPLayback bug.
3.5.3 - Fixed destroy debug bug.
3.5.2 - Fixed goTo debug bug again.
3.5.1 - Fixed goTo debug bug, and allowFullVideoPlayback option.
3.5.0 - Improved logic for slide timing, delay, and manual transition. Progressive now supports an offset. Added debug setting.
3.4.14 - Fixed an animation stutter when manually advancing slides / looping on videos is now optional.
3.4.13 - Prevented videos from auto-playing paused slideshows.
3.4.12 - Fixed issue with duplicated active class.
3.4.11 - Added module file for NPM imports (mjs).
3.4.10 - Added CSS to package.json.
3.4.9 - Fixed package.json command.
3.4.8 - Fixed minified file issue.
3.4.7 - Added Destroy and GoTo functions. Restored FadeInOut option for transition effect.
3.4.6 - Fixed loadHandler error
3.4.5 - Fixed gap with dash, smoother visibilityHandler animations
3.4.4 - Made dots look less awful. Added 'firstImageLoad' callback.
3.4.3 - Added 'dots' for indicators and babel to workflow
3.4.2 - Reverted 'first-image-loaded' class
3.4.1 - Fixed issue with initing multiple slideshows
3.4.0 - Added progress indicators and support for video
3.3.1 - Fixed issue with custom Events
3.3.0 - Added transitionStart and transitionEnd events
3.2.7 - Many QOL improvements; buttons will auto-pause slideshow while click/swipe will not
3.2.6 - Fixed prev/next button selector
3.2.5 - Loop false works again
3.2.4 - Fixed issue with tab-index on first slide
3.2.3 - Added support for buttons!
3.2.2 - Fixed issue with progressiveLoad.
3.2.1 - Fixing timing errors with pause/resume/click/swipe.
3.2.0 - Added click and swipe to advance.
3.1.5 - Cleaning up repo and getting ready for 4.0
3.1.4 - Support for multiple images within slides
3.1.3 - First slide no longer takes years to fade in on start
3.1.2 - Comment improvements, removed will-change from CSS
3.1.1 - Fixed setting paused issues, added option to enable pauseOnInactiveWindow
*/

class HeartSlider {
	constructor(userSettings) {
		this.reset(userSettings);
	}

	reset(userSettings) {
		var _this = this;
		const numericSettingRules = {
			delayStart: { min: 0 },
			delay: { min: 16.6667 },
			manualTransition: { min: 16.6667 },
			transition: { min: 0 },
			progressive: { min: 0, integer: true },
		};

		/* HeartSlider default settings */
		_this.settings = {
			allowFullVideoPlayback: false,
			buttons: false,
			clickToAdvance: false,
			debug: false,
			delayStart: 0,
			delay: 1000,
			effect: "fadeOut",
			loop: true,
			manualTransition: 400,
			paused: false,
			pauseOnInactiveWindow: false,
			keyboard: true, // Arrow keys advance the slideshow while it has focus
			label: "Slideshow", // Accessible name for the slideshow region
			progressive: 1, // Set to a number to load multiple slides ahead of time (0 = disabled)
			randomize: false, // false | "start" (random first slide) | "all" (random order)
			slideshow: ".heart-slideshow",
			slides: ".heart-slide",
			stackOnMobile: {
				enable: false,
				threshold: 768,
			},
			swipe: true,
			transition: 3000,
			counter: {
				enable: false,
				separator: " / ",
				container: null, // Selector or element to put the counter in, instead of the slideshow
			},
			progressIndicators: {
				enable: false,
				type: "dash",
				clickable: true,
				color: "#fff",
				container: null, // Selector or element to put the indicators in, instead of the slideshow
				// possible options:
				// type: "dot"
				// size: "small",
				// showProgress: true,
			},
		};

		/* Overwrite defaults with user-defined settings */
		for (var prop in userSettings) {
			if (this.settings.hasOwnProperty(prop)) {
				if (typeof userSettings[prop] === "object" && userSettings[prop] !== null && prop !== "slideshow") {
					const userGroup = userSettings[prop];
					/* Did the user say anything about `enable` themselves? */
					const hasExplicitEnable = Object.prototype.hasOwnProperty.call(userGroup, "enable");
					// Loop through each sub-property
					for (const subProp in userGroup) {
						// Re-assign defaults based on user settings
						const value = userGroup[subProp];
						if (this.settings[prop].hasOwnProperty(subProp)) {
							this.settings[prop][subProp] = value;
						}
					}
					/* Passing an options object turns the feature on, but only when the
					   user did not explicitly ask for it to stay off. */
					if (!hasExplicitEnable) {
						this.settings[prop].enable = true;
					}
				} else {
					// Validate numeric settings with per-setting rules, rather than one global minimum.
					if (typeof this.settings[prop] === "number") {
						const parsedValue = Number(userSettings[prop]);
						const numericRule = numericSettingRules[prop];
						if (numericRule) {
							const normalizedValue = numericRule.integer ? Math.floor(parsedValue) : parsedValue;
							userSettings[prop] = Math.max(normalizedValue, numericRule.min);
						} else {
							userSettings[prop] = parsedValue;
						}
					}
					this.settings[prop] = userSettings[prop];
				}
			}
		}

		/* Normalise randomize into false | "start" | "all" (true is an alias for "start") */
		if (this.settings.randomize === true) {
			this.settings.randomize = "start";
		} else if (this.settings.randomize !== "start" && this.settings.randomize !== "all") {
			this.settings.randomize = false;
		}

		if (typeof this.settings.stackOnMobile !== "object" || this.settings.stackOnMobile === null) {
			this.settings.stackOnMobile = {
				enable: Boolean(this.settings.stackOnMobile),
				threshold: 768,
			};
		}
		if (typeof this.settings.stackOnMobile.threshold !== "number" || !Number.isFinite(this.settings.stackOnMobile.threshold)) {
			this.settings.stackOnMobile.threshold = 768;
		}
		this.settings.stackOnMobile.threshold = Math.max(Number(this.settings.stackOnMobile.threshold), 0);

		/* Check to see if slideshow actually exists */
		/* If `slideshow` is a string, then use a query selector. If it is already a query selector, then use that. */
		this.slideshowSelector = typeof _this.settings.slideshow === "object" ? _this.settings.slideshow : document.querySelector(_this.settings.slideshow);

		/* Dont. Want. None. Unless. You. Got. Slides. Hun. */
		if (!this.slideshowSelector) return false;

		/* reset() can run again on a live slideshow (see removeEmptySlideAndReinit).
		   Drop the previous listeners first so they do not stack up. */
		this.removeEventListeners();

		/* Make sure HeartSlider wasn't already run on this element */
		if (this.slideshowSelector.classList.contains("first-image-loaded")) {
			console.warn("The HeartSlider element already had the first-image-loaded class on init. Please remove it to ensure loading works properly.");
			this.slideshowSelector.classList.remove("first-image-loaded");
			// this.destroy();
			// return false;
		}

		/* In case you forgot to add heart-slideshow class, add it so the CSS will work */
		if (!this.slideshowSelector.classList.contains("heart-slideshow")) {
			this.slideshowSelector.classList.add("heart-slideshow");
		}

		/* Grab all heart-slides */
		this.slides = Array.prototype.slice.apply(this.slideshowSelector.querySelectorAll(this.settings.slides));
		/* If there are no elements with the heart-slide class, then fallback to use the direct children of the main div */
		if (this.slides.length === 0) {
			const directChildren = this.slideshowSelector.children;
			// this.slides = Array.prototype.slice.apply(this.slideshowSelector.children);
			this.slides = [...directChildren].filter((child) => {
				if (child.tagName === "BUTTON") return false;
				/* Skip chrome HeartSlider injected itself on a previous init */
				return !child.classList.contains("progress-container") && !child.classList.contains("heart-counter");
			});
		}

		/* Setting up scoped variables */
		this.total = this.slides.length;
		this.index = 0;
		this.delayStartComplete = this.settings.delayStart <= 0;
		this.delayStartRemaining = this.settings.delayStart;
		this.delayStartStartedAt = 0;
		this.delayStartTimer = undefined;
		this.delayedStartVideo = undefined;
		this.delayedStartVideoTime = 0;
		this.kickstarted = false;
		this.originallyPaused = this.settings.paused;
		/* Why the slideshow is paused: "external" (pause() or the paused setting), "manual"
		   (navigation, a resume is scheduled), "video", "visibility", "stack" or "end".
		   Only a resume() undoes an external pause; the others undo only their own. */
		this.pausedBy = this.settings.paused ? "external" : null;
		/* First autoplay step of a resume() that is waiting for a fade to end */
		this.resumeStepTimer = undefined;
		/* Bumped by every instant jump, so a fade queued for the next frame knows to stand down */
		this.jumpCount = 0;
		this.stackOnMobileResizeHandler = undefined;
		this.stackModePauseTimer = undefined;
		this.isStackedOnMobile = false;
		this.pausedForStackOnMobile = false;
		this.pauseRequestedByVideo = false;
		/* Where rapid prev/next input is heading while a manual fade is still on screen */
		this.queuedIndex = undefined;
		this.queuedDirection = 1;
		this.transitionIsManual = false;
		/* Slides that have faded out but not yet been hidden. A fade that gets cut short
		   cancels its own cleanup, so whichever fade finishes next hides them all. */
		this.slidesToHide = new Set();
		/* Slides on screen, bottom to top. z-index follows this order, so a slide that is
		   still showing keeps its place when it is navigated back to. */
		this.slideStack = [];
		this.sweepTimer = undefined;
		/* A queued fade may start once the manual fade on screen is this far through */
		this.overlapTimer = undefined;
		this.overlapReady = true;
		// this.transitioning = false;

		/* Start */
		if (this.settings.randomize) this.index = Math.floor(Math.random() * this.total);
		this.buildPlayOrder(this.index);
		if (this.settings.progressive) this.progressiveLoad(this.index, true, this);
		if (this.settings.effect === "fadeInOut") this.slideshowSelector.classList.add("fade-in-out");

		this.firstIndex = this.index;
		this.configureStackOnMobile(this);

		/* Loop through each slide  */
		this.slides.forEach(function (slide, index) {
			if (index !== _this.firstIndex) {
				slide.setAttribute("aria-hidden", "true");
				slide.setAttribute("tabindex", "-1");
				slide.style.display = "none";
			}
			if (!slide.classList.contains("heart-slide")) {
				slide.classList.add("heart-slide");
			}
			if (_this.settings.swipe) {
				slide.setAttribute("draggable", "true");
			}
		});

		/* add styles to new slide */
		this.goToSlide(this.firstIndex, false, true);

		if (this.slides.length < 2) return false;

		if (!_this.settings.progressive) {
			_this.kickstartProgressiveTimer = setTimeout(() => {
				_this.slideshowSelector.classList.add("progressive-loading-disabled");
				_this.kickstart();
			}, 100);
		}

		this.initVis = function initVis() {
			return _this.heartVisibilityHandler(_this);
		};
		if (_this.settings.pauseOnInactiveWindow) {
			document.addEventListener("visibilitychange", this.initVis, true);
		}

		if (_this.settings.swipe) {
			// Store handler references so they can be removed in destroy()
			_this.swipeHandlers = _this.swipeHandler(_this);
			_this.slideshowSelector.addEventListener("touchstart", _this.swipeHandlers.handleTouchStart, { passive: true });
			/* Not passive: handleTouchMove calls preventDefault() to stop the page
			   scrolling underneath a horizontal swipe. */
			_this.slideshowSelector.addEventListener("touchmove", _this.swipeHandlers.handleTouchMove, { passive: false });
		}

		if (_this.settings.clickToAdvance) {
			// Store handler reference so it can be removed in destroy()
			_this.clickHandler = function (event) {
				if (event.target.nodeName === "BUTTON") return;
				// _this.pause();
				/* next() schedules its own resume via prevNextHandler, so none is set here.
				   Rapid clicks are queued by next(), so there is no throttle. */
				_this.next(_this, true);
			};
			_this.slideshowSelector.addEventListener("click", _this.clickHandler, false);
		}

		/* Progress Indicators */
		if (this.settings.progressIndicators && this.settings.progressIndicators.enable) {
			// find or create the indicator containing div, in the slideshow or a custom container
			const progressContainer = this.placeWidget(this.settings.progressIndicators.container, "progress-container");
			// Give it either a Dash or Dot style
			const type = this.settings.progressIndicators.type || "dash";
			progressContainer.classList.add("type-" + type);

			// Show progress or not
			// const showProgress = this.settings.progressIndicators.showProgress;
			// if (showProgress) {
			// 	progressContainer.classList.add("show-progress");
			// }

			// Create CSS variable for custom color
			const indicatorColor = this.settings.progressIndicators.color || "#fff";
			if (indicatorColor !== "#fff" && indicatorColor !== "#ffffff" && indicatorColor !== "white" && indicatorColor !== "rgb(255, 255, 255)" && indicatorColor !== "rgba(255, 255, 255, 1)") {
				progressContainer.style.setProperty("--indicator-color", indicatorColor);
			}

			// Clickable? Then create a button. Otherwise, just a div.
			const indicatorsAreClickable = !!this.settings.progressIndicators.clickable;
			const indicatorType = indicatorsAreClickable ? "button" : "div";

			/* Clickable indicators are real controls and need a name. Static ones are
			   decoration, and `aria-current` on the slides already carries the position. */
			if (indicatorsAreClickable) {
				progressContainer.setAttribute("role", "group");
				progressContainer.setAttribute("aria-label", "Choose slide");
				progressContainer.removeAttribute("aria-hidden");
			} else {
				progressContainer.setAttribute("aria-hidden", "true");
				progressContainer.removeAttribute("role");
				progressContainer.removeAttribute("aria-label");
			}

			progressContainer.style.setProperty("--total", this.total);

			// fill it with the appropriate number of markers
			if (progressContainer.childElementCount > 0) {
				progressContainer.innerHTML = "";
			}
			for (let index = 0; index < this.total; index++) {
				const indicator = document.createElement(indicatorType);
				indicator.classList.add("indicator");
				indicator.setAttribute("data-index", index);
				if (indicatorsAreClickable) {
					/* Without this a screen reader just announces an unnamed button */
					indicator.setAttribute("type", "button");
					indicator.setAttribute("aria-label", "Go to slide " + (index + 1) + " of " + this.total);
				}
				indicator.addEventListener("click", (event) => {
					if (index === this.index) return;

					// _this.pause();
					const isManuallyCalled = true;
					const isFirstSlide = false;
					const skipDefaultTransition = true;
					this.clearAllTimers();
					_this.goToSlide(index, isManuallyCalled, isFirstSlide, skipDefaultTransition);

					/* Shares scheduleResume's single timer, so a pending resume from a
					   button or arrow key is replaced rather than firing a second time */
					_this.scheduleResume(_this.settings.transition + _this.settings.delay * 1.25);
				});
				progressContainer.appendChild(indicator);
			}
			this.progressContainerSelector = progressContainer;
			this.progressIndicators = progressContainer.querySelectorAll(".indicator");
			window.requestAnimationFrame(() => {
				const firstIndicator = this.progressIndicators[this.firstIndex];
				if (firstIndicator === undefined) return;
				firstIndicator.classList.add("active", "first");
				/* goToSlide marks every later slide; the first one has to be marked here,
				   otherwise nothing is current until the slideshow advances. */
				if (firstIndicator.tagName === "BUTTON") {
					firstIndicator.setAttribute("aria-current", "true");
				}
			});
		}

		/* Slide Counter */
		if (this.settings.counter && this.settings.counter.enable) {
			const counter = this.placeWidget(this.settings.counter.container, "heart-counter");
			/* Decorative: an auto-advancing live region would announce on every slide.
			   The indicators carry the position for assistive tech instead. */
			counter.setAttribute("aria-hidden", "true");
			counter.innerHTML = "";

			const current = document.createElement("span");
			current.classList.add("heart-counter-current");
			const separator = document.createElement("span");
			separator.classList.add("heart-counter-separator");
			separator.textContent = this.settings.counter.separator;
			const totalEl = document.createElement("span");
			totalEl.classList.add("heart-counter-total");
			totalEl.textContent = String(this.total);

			counter.appendChild(current);
			counter.appendChild(separator);
			counter.appendChild(totalEl);
			this.counterSelector = counter;
			this.counterCurrentSelector = current;
			this.updateCounter(this.index);
		}

		/* Accessible region + keyboard control */
		_this.slideshowSelector.setAttribute("role", "region");
		_this.slideshowSelector.setAttribute("aria-roledescription", "carousel");
		if (!_this.slideshowSelector.hasAttribute("aria-label") && _this.settings.label) {
			_this.slideshowSelector.setAttribute("aria-label", _this.settings.label);
		}
		/* Restart the arrow's focus-shadow fade (see .heart-focus-replay in the CSS) */
		function replayFocusFade(button) {
			button.classList.toggle("heart-focus-replay");
		}

		if (_this.settings.keyboard) {
			/* Needs to be focusable for the arrow keys to have somewhere to land */
			if (!_this.slideshowSelector.hasAttribute("tabindex")) {
				_this.slideshowSelector.setAttribute("tabindex", "0");
			}
			_this.keyboardHandler = function (event) {
				if (event.altKey || event.ctrlKey || event.metaKey) return;
				let handled = true;
				/* Arrow keys pressed on a prev/next button bubble up here. Hand focus to
				   the button matching the direction, or focus (and its ring) stays stuck
				   on whichever button was tabbed to first. */
				const onArrowButton = event.target.matches && event.target.matches(".heart-prev, .heart-next");
				const focusArrowButton = function (className) {
					if (!onArrowButton) return;
					const target = _this.slideshowSelector.querySelector("button." + className);
					if (target) {
						target.focus();
						replayFocusFade(target);
					}
				};
				if (event.key === "ArrowRight") {
					focusArrowButton("heart-next");
					_this.next(_this, true);
				} else if (event.key === "ArrowLeft") {
					focusArrowButton("heart-prev");
					_this.previous(_this, true);
				} else if (event.key === "Home") {
					_this.clearAllTimers();
					_this.goToSlide(0, true, false, true);
					/* Jumps bypass prevNextHandler, so the resume is scheduled here */
					_this.scheduleResume(_this.settings.transition + _this.settings.delay * 1.25);
				} else if (event.key === "End") {
					_this.clearAllTimers();
					_this.goToSlide(_this.total - 1, true, false, true);
					_this.scheduleResume(_this.settings.transition + _this.settings.delay * 1.25);
				} else {
					handled = false;
				}
				/* Stop the page scrolling out from under the slideshow.
				   Arrow keys get their resume from prevNextHandler, so none is set here. */
				if (handled) event.preventDefault();
			};
			_this.slideshowSelector.addEventListener("keydown", _this.keyboardHandler);
		}

		/* Slideshow Buttons */
		const slideshowButtons = _this.slideshowSelector.querySelectorAll("button[class*='heart-']");
		if (_this.settings.buttons || slideshowButtons.length === 2) {
			function buttonHandler(button) {
				replayFocusFade(button);
				// _this.pause();
				/* Rapid presses are queued by next()/previous(), so there is no throttle */
				if (button.classList.contains("heart-next")) {
					_this.next(_this, true);
				} else if (button.classList.contains("heart-prev")) {
					_this.previous(_this, true);
				}
			}
			if (slideshowButtons.length === 0) {
				const buttonClasses = ["heart-prev", "heart-next"];
				for (var i = 0; i < buttonClasses.length; i++) {
					var button = document.createElement("button");
					button.classList.add(buttonClasses[i]);
					button.setAttribute("aria-label", buttonClasses[i].replace("heart-", ""));
					button.setAttribute("tabindex", "0");
					button.addEventListener(
						"click",
						function (e) {
							buttonHandler(e.currentTarget);
						},
						false,
					);
					_this.slideshowSelector.appendChild(button);
				}
			} else {
				// loop through slideshowbuttons and add event listeners
				for (const button of slideshowButtons) {
					button.setAttribute("tabindex", "0");
					const ariaLabel = button.classList.contains("heart-prev") ? "prev" : "next";
					button.setAttribute("aria-label", ariaLabel);
					button.addEventListener(
						"click",
						function (e) {
							buttonHandler(e.currentTarget);
						},
						false,
					);
				}
			}
		}
	}
	/* Promote a single data-* attribute onto its real attribute. */
	promoteLazyAttribute(element, attribute) {
		const lazyValue = element.getAttribute("data-" + attribute);
		if (lazyValue && element.getAttribute(attribute) === null) {
			element.setAttribute(attribute, lazyValue);
			element.setAttribute("data-" + attribute, "");
			return true;
		}
		return false;
	}
	/* Promote every lazy attribute on an <img>, <source> or <video>. */
	promoteLazyAttributes(element, attributes = ["sizes", "srcset", "src"]) {
		let promoted = false;
		for (const attribute of attributes) {
			if (this.promoteLazyAttribute(element, attribute)) promoted = true;
		}
		return promoted;
	}
	/* <picture> sources must be promoted before the <img> inside them, otherwise the
	   browser has already settled on the fallback by the time the sources appear. */
	promotePictureSources(targetSlide) {
		const pictureSources = targetSlide.querySelectorAll("picture source");
		for (const source of pictureSources) {
			this.promoteLazyAttributes(source, ["sizes", "srcset", "src"]);
		}
		return pictureSources.length > 0;
	}
	/* Build the running order for randomize: "all".
	   The current slide is placed first so the next step is never a repeat. */
	buildPlayOrder(startIndex = this.index) {
		if (this.settings.randomize !== "all" || this.total < 3) {
			this.playOrder = undefined;
			return;
		}
		const order = [];
		for (let i = 0; i < this.total; i++) {
			if (i !== startIndex) order.push(i);
		}
		/* Fisher-Yates */
		for (let i = order.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			const swap = order[i];
			order[i] = order[j];
			order[j] = swap;
		}
		order.unshift(startIndex);
		this.playOrder = order;
	}
	/* The slide that follows `fromIndex`, honouring a shuffled running order.
	   Does not reshuffle, so it is safe to use for look-ahead preloading. */
	upcomingIndex(fromIndex) {
		if (!this.playOrder) return (fromIndex + 1 + this.total) % this.total;
		const position = this.playOrder.indexOf(fromIndex);
		if (position === -1 || position + 1 >= this.playOrder.length) return this.playOrder[0];
		return this.playOrder[position + 1];
	}
	/* The slide that comes before `fromIndex`, honouring a shuffled running order.
	   The mirror of upcomingIndex, and likewise free of side effects. */
	precedingIndex(fromIndex) {
		if (!this.playOrder) return (fromIndex - 1 + this.total) % this.total;
		const position = this.playOrder.indexOf(fromIndex);
		if (position <= 0) return this.playOrder[this.playOrder.length - 1];
		return this.playOrder[position - 1];
	}
	/* goToSlide already preloads the target and the slides after it, which covers going
	   forward. Going backward, the slide the viewer will want next is the one *before* the
	   target, so that single slide is the only extra preload worth doing here. */
	preloadBehind(indexToProgressiveLoad, direction) {
		if (direction >= 0 || indexToProgressiveLoad === undefined) return;
		if (!this.settings.progressive) return;
		this.progressiveLoad(indexToProgressiveLoad);
	}
	/* Walk `steps` slides ahead of `fromIndex` in the running order. */
	lookaheadIndex(fromIndex, steps) {
		let index = fromIndex;
		for (let i = 0; i < steps; i++) {
			index = this.upcomingIndex(index);
		}
		return index;
	}
	/* Move one step forward (1) or back (-1), reshuffling at the end of a cycle. */
	advanceIndex(step) {
		if (!this.playOrder) return (this.index + step + this.total) % this.total;
		let position = this.playOrder.indexOf(this.index);
		if (position === -1) {
			this.buildPlayOrder(this.index);
			position = 0;
		}
		let nextPosition = position + step;
		if (nextPosition >= this.playOrder.length) {
			/* Start a fresh cycle from where we are, so no slide repeats back to back */
			this.buildPlayOrder(this.index);
			nextPosition = 1;
		} else if (nextPosition < 0) {
			nextPosition = this.playOrder.length - 1;
		}
		return this.playOrder[nextPosition];
	}
	/* Highlight the progress indicator for `index`. `instant` skips the soft fade-in,
	   so the dot keeps up with rapid manual navigation (see .heart-seeking in the CSS). */
	markActiveIndicator(index, instant = false) {
		const progressContainerSelector = this.progressContainerSelector;
		const progressIndicators = this.progressIndicators;
		if (progressContainerSelector === undefined || progressIndicators === undefined || progressIndicators.length === 0) return;
		progressContainerSelector.classList.toggle("heart-seeking", instant);
		const newActiveIndicator = progressIndicators[index];
		const alreadyActiveIndicators = progressContainerSelector.querySelectorAll(".active");
		for (const staleIndicator of alreadyActiveIndicators) {
			staleIndicator.classList.remove("active", "first");
			staleIndicator.removeAttribute("aria-current");
		}
		if (newActiveIndicator !== undefined) {
			newActiveIndicator.classList.add("active");
			if (newActiveIndicator.tagName === "BUTTON") {
				newActiveIndicator.setAttribute("aria-current", "true");
			}
		}
	}
	/* True while a fade the viewer asked for is still on screen. */
	manualFadeInProgress() {
		return this.transitionIsManual && (this.transitioning || this.transitionEndTimer !== undefined);
	}
	/* Prev/next input that lands mid-fade moves a queued destination instead of being
	   dropped. Returns false when nothing is fading, so the step should run right away. */
	queueStep(direction) {
		if (!this.manualFadeInProgress()) return false;
		const from = this.queuedIndex !== undefined ? this.queuedIndex : this.index;
		/* Without loop, the ends are hard stops for queued steps too */
		if (!this.settings.loop) {
			if (direction > 0 && this.upcomingIndex(from) === this.firstIndex) return true;
			if (direction < 0 && from === this.firstIndex) return true;
		}
		this.queuedIndex = direction > 0 ? this.upcomingIndex(from) : this.precedingIndex(from);
		this.queuedDirection = direction;
		/* Show where we're headed straight away, so every press visibly registers */
		this.markActiveIndicator(this.queuedIndex, true);
		this.updateCounter(this.queuedIndex);
		/* Keep autoplay from cutting in before the queue has played out */
		this.scheduleResume(this.settings.manualTransition * 2 + this.settings.transition + this.settings.delay);
		/* Already past the overlap point, so there is nothing to wait for */
		if (this.overlapReady) this.playQueuedStep();
		return true;
	}
	/* Fade straight to the queued destination, however many steps away it is,
	   overlapping the fade that is still on screen. */
	playQueuedStep() {
		const target = this.queuedIndex;
		const direction = this.queuedDirection;
		this.queuedIndex = undefined;
		if (target === undefined) return;
		if (target === this.index) {
			/* Steps cancelled out; point the indicators back at this slide */
			this.markActiveIndicator(this.index, true);
			this.updateCounter(this.index);
			return;
		}
		const atStart = !this.settings.loop && target === this.firstIndex;
		const indexToProgressiveLoad = direction < 0 && !atStart ? this.precedingIndex(target) : undefined;
		this.pause(this, "manual");
		this.scheduleResume(this.settings.transition + this.settings.delay);
		this.preloadBehind(indexToProgressiveLoad, direction);
		/* Skipping the default transition lets this fade start over the one still running */
		this.goToSlide(target, true, false, true);
	}
	/* z-index follows the on-screen stack: the top slide gets 20, each one below a step less. */
	restackSlides() {
		const top = this.slideStack.length - 1;
		this.slideStack.forEach((slide, position) => {
			slide.style.zIndex = String(Math.max(20 - (top - position), 1));
		});
	}
	/* Hide every slide waiting on cleanup that can no longer be seen: faded right out, or
	   under a fully opaque slide. Overlapping fades finish at different times, so this
	   checks what is actually on screen and keeps checking until nothing is left. */
	/* Take a slide off screen: hidden from assistive tech, out of the tab order, display:none. */
	hideSlide(slide) {
		this.slidesToHide.delete(slide);
		slide.classList.remove("heart-leaving");
		slide.style.zIndex = "";
		slide.style.transitionDelay = 0 + "ms";
		slide.style.transitionDuration = 0 + "ms";
		slide.setAttribute("aria-hidden", "true");
		slide.setAttribute("tabindex", "-1");
		// Add display:none for performance after fade completes
		slide.style.display = "none";
		const videoElement = slide.querySelector("video");
		if (videoElement !== null) {
			videoElement.pause();
			videoElement.currentTime = 0;
		}
	}
	sweepHiddenSlides() {
		clearTimeout(this.sweepTimer);
		this.sweepTimer = undefined;
		const hide = (slide) => this.hideSlide(slide);
		let covered = false;
		for (let position = this.slideStack.length - 1; position >= 0; position--) {
			const slide = this.slideStack[position];
			const opacity = parseFloat(window.getComputedStyle(slide).opacity);
			if (this.slidesToHide.has(slide) && (covered || opacity === 0)) {
				hide(slide);
				this.slideStack.splice(position, 1);
			}
			if (opacity >= 0.999) covered = true;
		}
		/* Anything not on the stack has nothing to wait for */
		for (const slide of this.slidesToHide) {
			if (!this.slideStack.includes(slide)) hide(slide);
		}
		this.restackSlides();
		if (this.slidesToHide.size > 0) {
			this.sweepTimer = setTimeout(() => this.sweepHiddenSlides(), 100);
		}
	}
	/* Find or create the counter / indicator element (`className`). It lives in the
	   slideshow unless `container` (a selector or element) names somewhere else. A
	   container that already has that class is used as the element itself. */
	placeWidget(container, className) {
		let host = this.slideshowSelector;
		if (container) {
			const target = typeof container === "string" ? document.querySelector(container) : container;
			if (target instanceof Element) {
				host = target;
			} else {
				console.warn("HeartSlider: no element matches the container " + JSON.stringify(container) + " for ." + className + ". Using the slideshow instead.");
			}
		}
		const detached = host !== this.slideshowSelector;
		let widget = host.classList.contains(className) ? host : host.querySelector("." + className);
		if (!widget) {
			widget = document.createElement("div");
			/* Marks it as ours, so destroy() removes it rather than just emptying it */
			widget.setAttribute("data-heartslider", "");
		}
		widget.classList.add(className);
		widget.classList.toggle("heart-detached", detached);
		/* Inside the slideshow it goes last, as before; elsewhere it stays where it is */
		if (!detached || !widget.parentNode) host.appendChild(widget);
		widget.classList.toggle("is-stacked-mobile", detached && !!this.isStackedOnMobile);
		return widget;
	}
	/* Detached widgets sit outside the slideshow, so its stacked-mobile class cannot
	   reach them in CSS. Mirror it onto them instead. */
	syncDetachedWidgets() {
		for (const widget of [this.progressContainerSelector, this.counterSelector]) {
			if (widget && widget.classList.contains("heart-detached")) {
				widget.classList.toggle("is-stacked-mobile", !!this.isStackedOnMobile);
			}
		}
	}
	/* Undo placeWidget: remove what we created, or empty and untag an element the page supplied. */
	removeWidget(widget) {
		if (!widget) return;
		if (widget.hasAttribute("data-heartslider") || !widget.classList.contains("heart-detached")) {
			widget.remove();
			return;
		}
		widget.innerHTML = "";
		widget.classList.remove("heart-detached", "heart-seeking", "is-stacked-mobile", "type-dash", "type-dot");
		["role", "aria-label", "aria-hidden"].forEach((attribute) => widget.removeAttribute(attribute));
		widget.style.removeProperty("--total");
		widget.style.removeProperty("--indicator-color");
	}
	/* Keep the visible slide counter in step. */
	updateCounter(currentIndex = this.index) {
		if (!this.counterCurrentSelector) return;
		this.counterCurrentSelector.textContent = String(currentIndex + 1);
	}
	/* Detach everything reset() attaches. Safe to call before the first init. */
	removeEventListeners() {
		if (this.initVis) {
			document.removeEventListener("visibilitychange", this.initVis, true);
		}
		if (this.stackOnMobileResizeHandler) {
			window.removeEventListener("resize", this.stackOnMobileResizeHandler);
			this.stackOnMobileResizeHandler = undefined;
		}
		if (this.slideshowSelector) {
			if (this.swipeHandlers) {
				this.slideshowSelector.removeEventListener("touchstart", this.swipeHandlers.handleTouchStart);
				this.slideshowSelector.removeEventListener("touchmove", this.swipeHandlers.handleTouchMove);
				this.swipeHandlers = undefined;
			}
			if (this.clickHandler) {
				this.slideshowSelector.removeEventListener("click", this.clickHandler);
				this.clickHandler = undefined;
			}
			if (this.keyboardHandler) {
				this.slideshowSelector.removeEventListener("keydown", this.keyboardHandler);
				this.keyboardHandler = undefined;
			}
		}
	}
	configureStackOnMobile(_this = this) {
		if (_this.stackOnMobileResizeHandler) {
			window.removeEventListener("resize", _this.stackOnMobileResizeHandler);
			_this.stackOnMobileResizeHandler = undefined;
		}

		const mobileStacking = _this.settings.stackOnMobile;
		const stackEnabled = mobileStacking && mobileStacking.enable;

		_this.slideshowSelector.classList.toggle("stack-on-mobile", stackEnabled);
		if (!stackEnabled) {
			_this.applyStackModeVideoBehavior(false, _this);
			_this.isStackedOnMobile = false;
			_this.pausedForStackOnMobile = false;
			_this.slideshowSelector.classList.remove("is-stacked-mobile");
			_this.syncDetachedWidgets();
			return;
		}

		const stackThreshold = Math.max(Number(mobileStacking.threshold || 768), 0);
		_this.stackOnMobileResizeHandler = () => {
			const shouldStack = window.innerWidth <= stackThreshold;
			const justExitedStackMode = !shouldStack && _this.isStackedOnMobile;
			const justEnteredStackMode = shouldStack && !_this.isStackedOnMobile;
			_this.isStackedOnMobile = shouldStack;
			_this.slideshowSelector.classList.toggle("is-stacked-mobile", shouldStack);
			_this.syncDetachedWidgets();

			if (justEnteredStackMode) {
				_this.pausedForStackOnMobile = !_this.settings.paused;
				if (_this.stackModePauseTimer) {
					clearTimeout(_this.stackModePauseTimer);
					_this.stackModePauseTimer = undefined;
				}
				_this.stackModePauseTimer = setTimeout(() => {
					if (_this.pausedForStackOnMobile && _this.isStackedOnMobile && !_this.settings.paused) {
						_this.pause(_this, "stack");
					}
					_this.stackModePauseTimer = undefined;
					_this.applyStackModeVideoBehavior(true, _this);
					_this.loadAllContent(_this);
				}, _this.settings.transition / 2);
			}

			if (justExitedStackMode) {
				if (_this.stackModePauseTimer) {
					clearTimeout(_this.stackModePauseTimer);
					_this.stackModePauseTimer = undefined;
				}
				_this.applyStackModeVideoBehavior(false, _this);
				/* A pause asked for from outside while stacked still stands */
				if (_this.pausedForStackOnMobile && _this.settings.paused && _this.pausedBy !== "external") {
					_this.resume();
				}
				_this.pausedForStackOnMobile = false;
			}
		};

		_this.stackOnMobileResizeHandler();
		window.addEventListener("resize", _this.stackOnMobileResizeHandler, { passive: true });
	}
	applyStackModeVideoBehavior(enableForStackMode, _this = this) {
		const videos = _this.slideshowSelector.querySelectorAll("video");

		for (const video of videos) {
			if (enableForStackMode) {
				if (video.getAttribute("data-heartslider-stack-orig-autoplay") === null) {
					video.setAttribute("data-heartslider-stack-orig-autoplay", video.autoplay ? "true" : "false");
				}
				if (video.getAttribute("data-heartslider-stack-orig-loop") === null) {
					video.setAttribute("data-heartslider-stack-orig-loop", video.loop ? "true" : "false");
				}

				video.autoplay = true;
				video.loop = true;
				video.setAttribute("autoplay", "");
				video.setAttribute("loop", "");

				const playPromise = video.play();
				if (playPromise && typeof playPromise.catch === "function") {
					playPromise.catch(() => {});
				}
			} else {
				const originalAutoplay = video.getAttribute("data-heartslider-stack-orig-autoplay");
				const originalLoop = video.getAttribute("data-heartslider-stack-orig-loop");

				if (originalAutoplay !== null) {
					const shouldAutoplay = originalAutoplay === "true";
					video.autoplay = shouldAutoplay;
					if (shouldAutoplay) {
						video.setAttribute("autoplay", "");
					} else {
						video.removeAttribute("autoplay");
					}
					video.removeAttribute("data-heartslider-stack-orig-autoplay");
				}

				if (originalLoop !== null) {
					const shouldLoop = originalLoop === "true";
					video.loop = shouldLoop;
					if (shouldLoop) {
						video.setAttribute("loop", "");
					} else {
						video.removeAttribute("loop");
					}
					video.removeAttribute("data-heartslider-stack-orig-loop");
				}
			}
		}
	}
	kickstart() {
		const _this = this;
		if (_this.kickstarted) return;
		_this.kickstarted = true;
		if (_this.settings.progressive) {
			_this.slideshowSelector.classList.add("first-image-loaded");
			var startProgressiveLoad = function startProgressiveLoad() {
				if (_this.firstImageLoad) {
					_this.firstImageLoad(_this);
				}
				_this.kickstartProgressiveLoadTimer = setTimeout(() => {
					for (let i = 1; i <= _this.settings.progressive; i++) {
						_this.progressiveLoad(_this.lookaheadIndex(_this.firstIndex, i));
					}
				}, _this.settings.delay);
			};

			window.requestAnimationFrame(startProgressiveLoad);
		}
		if (!_this.settings.paused) {
			_this.scheduleStart();
		}
	}
	hasDelayedStartPending() {
		return this.settings.delayStart > 0 && !this.delayStartComplete && this.delayStartRemaining > 0;
	}
	pauseDelayedStartVideo(videoElement) {
		if (videoElement === null) return;

		this.delayedStartVideo = videoElement;
		this.delayedStartVideoTime = videoElement.currentTime || 0;
		videoElement.pause();
	}
	playSlideVideo(videoElement, preserveCurrentTime = false) {
		if (videoElement === null) return false;

		if (preserveCurrentTime) {
			videoElement.currentTime = this.delayedStartVideoTime || 0;
		} else {
			videoElement.currentTime = 0;
		}

		const playPromise = videoElement.play();
		if (playPromise && typeof playPromise.catch === "function") {
			playPromise.catch(() => {});
		}

		if (this.delayedStartVideo === videoElement) {
			this.delayedStartVideo = undefined;
			this.delayedStartVideoTime = 0;
		}

		if (this.settings.allowFullVideoPlayback) {
			this.setupVideoSlideDuration(videoElement);
			return true;
		}

		return false;
	}
	setupVideoSlideDuration(videoElement) {
		const _this = this;

		/* If the video metadata is already loaded, then calculate slide duration */
		/* Otherwise, wait for that info to load */
		if (videoElement.duration && typeof videoElement.duration === "number") {
			adjustSlideTime(videoElement);
		} else {
			videoElement.onloadedmetadata = function () {
				adjustSlideTime(videoElement);
			};
		}

		/* Changes the duration of the given slide to make sure the video plays through */
		function adjustSlideTime(videoElement) {
			if (_this.isStackedOnMobile) {
				return;
			}
			/* Paused from outside (e.g. goTo() on a paused slideshow): there is no autoplay
			   to hold back, and the timer below would otherwise restart it. */
			if (_this.settings.paused && _this.pausedBy === "external") {
				return;
			}
			const totalDuration = _this.settings.delay + _this.settings.transition * 2;
			const videoSlideDuration = Math.max(videoElement.duration * 1000 - totalDuration, 0);
			// TODO: If video is not long enough, progressively slow down the last half second so it comes to a gentle stop
			if (videoSlideDuration >= 0) {
				let timingOffset = 0;
				_this.pauseRequestedByVideo = true;
				_this.pause(_this, "video");
				if (_this.videoSlideTimer) {
					clearTimeout(_this.videoSlideTimer);
				}
				if (_this.manualTimeout) {
					clearTimeout(_this.manualTimeout);
					timingOffset = Date.now() - _this.transitionStartTime;
				}
				_this.videoSlideTimer = setTimeout(
					() => {
						if (!_this.originallyPaused && _this.pauseRequestedByVideo) {
							// Do not progress on a manually-controlled slideshow
							_this.resume();
						}
						_this.pauseRequestedByVideo = false;
					},
					videoSlideDuration + _this.settings.transition - timingOffset,
				);
			}
		}
	}
	scheduleKickoff() {
		if (this.settings.paused) return;
		clearTimeout(this.kickoffTimer);

		this.kickoffTimer = setTimeout(() => {
			this.resume();
			this.kickoffTimer = undefined;
		}, this.settings.delay);
	}
	scheduleStart() {
		if (!this.hasDelayedStartPending()) {
			this.scheduleKickoff();
			return;
		}

		const firstSlideVideo = this.currentSlide ? this.currentSlide.querySelector("video") : null;
		if (firstSlideVideo !== null) {
			this.pauseDelayedStartVideo(firstSlideVideo);
		}

		clearTimeout(this.delayStartTimer);
		this.delayStartStartedAt = Date.now();
		this.delayStartTimer = setTimeout(() => {
			let handledVideoTiming = false;

			this.delayStartComplete = true;
			this.delayStartRemaining = 0;
			this.delayStartStartedAt = 0;
			this.delayStartTimer = undefined;

			if (this.delayedStartVideo && this.currentSlide === this.slides[this.firstIndex]) {
				handledVideoTiming = this.playSlideVideo(this.delayedStartVideo, true);
			} else {
				this.delayedStartVideo = undefined;
				this.delayedStartVideoTime = 0;
			}

			if (!handledVideoTiming && !this.settings.paused) {
				this.scheduleKickoff();
			}
		}, this.delayStartRemaining);
	}
	on(type, callback) {
		const _this = this;
		const supportedEvents = ["transitionStart", "transitionEnd", "firstImageLoad"];
		if (supportedEvents.includes(type)) {
			if (typeof callback === "function") {
				function callbackHandler(_this) {
					let event = new CustomEvent(type, {
						detail: {
							slideshow: _this,
						},
					});
					_this.slideshowSelector.dispatchEvent(event);
					callback(event.detail.slideshow, event.detail.slideshow.slideshowSelector, event.detail.slideshow.currentSlide);
				}
				if (type === "transitionStart") {
					_this.transitionStart = function (_this) {
						callbackHandler(_this);
					};
				}
				if (type === "transitionEnd") {
					_this.transitionEnd = function (_this) {
						callbackHandler(_this);
					};
				}
				if (type === "firstImageLoad") {
					_this.firstImageLoad = function (_this) {
						callbackHandler(_this);
					};
				}
			} else {
				if (_this.settings.debug) console.warn("Your second argument for " + type + " must be a function.");
			}
		} else {
			if (_this.settings.debug) console.warn("\x22" + type + "\x22 is not a valid event. Try one of these:", supportedEvents);
		}
	}

	swipeHandler(_this) {
		this.xDown = null;
		this.yDown = null;

		function getTouches(evt) {
			return evt.touches || evt.originalEvent.touches;
		}

		function handleTouchStart(evt) {
			const firstTouch = getTouches(evt)[0];
			this.xDown = firstTouch.clientX;
			this.yDown = firstTouch.clientY;
		}

		function handleTouchMove(evt) {
			if (!this.xDown || !this.yDown) {
				return;
			}

			var xUp = evt.touches[0].clientX;
			var yUp = evt.touches[0].clientY;

			var xDiff = this.xDown - xUp;
			var yDiff = this.yDown - yUp;

			if (Math.abs(xDiff) > Math.abs(yDiff)) {
				if (xDiff > 0) {
					evt.preventDefault();
					/* Right swipe */
					// _this.pause();
					_this.next(_this, true);
				} else {
					evt.preventDefault();
					/* Left swipe */
					// _this.pause();
					_this.previous(_this, true);
				}
			}
			/* reset values */
			this.xDown = null;
			this.yDown = null;
		}
		return {
			getTouches: getTouches,
			handleTouchStart: handleTouchStart,
			handleTouchMove: handleTouchMove,
		};
	}
	heartVisibilityHandler(_this = this) {
		let targetSlide = _this.currentSlide;
		let prevSlide = _this.previousSlide;
		_this.currentSlideProgress = _this.currentSlideProgress || 0;
		/* Disables the slideshow when the window in not in view */
		if (_this !== null && _this.settings.pauseOnInactiveWindow && _this.settings.slideshow !== null) {
			if (document.visibilityState == "hidden") {
				if (_this.settings.debug) console.log("%cWindow Lost Focus. HeartSlider is Paused.", "font-style: italic; font-size: 0.9em; color: #757575; padding: 0.2em;");
				// _this.visSlides = { current: targetSlide, previous: prevSlide };
				// console.log(_this.visSlides);
				_this.pause(_this, "visibility");
				let currentSlideOpacity = window.getComputedStyle(targetSlide).opacity;
				_this.currentSlideProgress = 1 - currentSlideOpacity;
				if (_this.currentSlideProgress > 0) {
					targetSlide.style.opacity = _this.currentSlideProgress;
					prevSlide.style.opacity = 1;
				}
			} else {
				// if (_this.visSlides !== undefined) {
				// 	if (_this.visSlides.current !== targetSlide) {
				// 		targetSlide = _this.visSlides.current;
				// 	}
				// 	if (_this.visSlides.previous !== prevSlide) {
				// 		prevSlide = _this.visSlides.previous;
				// 	}
				// }
				if (_this.settings.debug) console.log("%cRegained Focus. Resumed HeartSlider.", "font-style: italic; font-size: 0.9em; color: #6F9F67; padding: 0.2em;");
				if (_this.currentSlideProgress > 0) {
					targetSlide.style.transitionDuration = _this.settings.transition * _this.currentSlideProgress + "ms";
					targetSlide.style.transitionTimingFunction = "ease-out";
				}
				targetSlide.style.opacity = "";
				prevSlide.style.opacity = "";
				// console.log(`resuming in ${_this.settings.delay * 0.75}ms`);
				/* Only undo a pause the hidden tab caused. A slideshow paused from outside
				   (say, a hover that ended) stays paused when the tab comes back. */
				if (!_this.originallyPaused && _this.pausedBy === "visibility") {
					if (_this.visResumeTimer) clearTimeout(_this.visResumeTimer);
					const timeToResume = _this.settings.transition * _this.currentSlideProgress + _this.settings.delay;
					_this.visResumeTimer = setTimeout(() => {
						// resumeAfterVisChange(_this);
						targetSlide.style.transitionDuration = "0ms";
						targetSlide.style.transitionTimingFunction = "";
						if (_this.settings.paused && _this.pausedBy === "visibility") _this.resume();
					}, timeToResume);
				}
				// return;
			}
		}
	}
	goToSlide(targetIndex, isManuallyCalled = false, isFirstSlide = false, skipDefaultTransition = false) {
		/* If targetIndex is not a number, then convert it */
		if (typeof targetIndex !== "number") targetIndex = Number(targetIndex);

		/* Already showing this slide. A plain call has nothing to fade, so it must leave
		   `transitioning` alone: nothing would clear it, and every later step would be refused. */
		const requestedIndex = (targetIndex + this.total) % this.total;
		if (requestedIndex === this.index && this.currentSlide === this.slides[requestedIndex] && !isManuallyCalled && !isFirstSlide && !skipDefaultTransition) {
			if (this.settings.debug) console.log("HeartSlider: already on slide " + requestedIndex + ", nothing to do.");
			return false;
		}

		/* Check if slides are animating, if so, don't run this again. */
		if (this.transitioning && !skipDefaultTransition) {
			if (this.settings.debug) console.warn("HeartSlider: step to slide " + requestedIndex + " ignored: a transition is still running.");
			return false;
		}

		/* An instant jump made after this call, but before its frame comes round, wins */
		const jumpsAtCall = this.jumpCount;

		/* Set transitioning to true */
		this.transitioning = true;
		this.transitionStartTime = Date.now();

		// this.pause();
		// if (this.slides[targetIndex] && this.slides[targetIndex].querySelector("video")) {
		// 	console.log("clearing timers from within goToSlide");
		// 	this.clearAllTimers();
		// }
		// this.settings.paused = false;

		/* 
		1) Remove the old active class
		2) Find the new active slide
		3) Add the new active class 
		*/

		var _this = this;
		this.previousSlide = this.slides[this.index];
		var newTargetIndex = (targetIndex + this.total) % this.total;
		this.currentSlide = this.slides[newTargetIndex];

		/* Update Progress Indicators and the slide counter */
		this.markActiveIndicator(newTargetIndex, isManuallyCalled || skipDefaultTransition);
		this.updateCounter(newTargetIndex);

		/* Fade duration */
		var duration = isManuallyCalled || isFirstSlide || skipDefaultTransition ? _this.settings.manualTransition : _this.settings.transition;
		this.transitionDuration = duration;
		this.transitionIsManual = isManuallyCalled || skipDefaultTransition;

		/* Queued input waits until this fade is a fifth of the way in, then overlaps it */
		clearTimeout(this.overlapTimer);
		this.overlapTimer = undefined;
		this.overlapReady = !this.transitionIsManual;
		if (this.transitionIsManual) {
			this.overlapTimer = setTimeout(() => {
				this.overlapTimer = undefined;
				this.overlapReady = true;
				this.playQueuedStep();
			}, duration / 5);
		}

		this.index = newTargetIndex;

		if (!isFirstSlide) {
			this.progressiveLoad(newTargetIndex);
		}
		// Load multiple slides ahead based on progressive setting
		if (_this.settings.progressive) {
			for (let i = 1; i <= _this.settings.progressive; i++) {
				this.progressiveLoad(this.lookaheadIndex(newTargetIndex, i));
			}
		}

		function changeSlides() {
			if (_this.jumpCount !== jumpsAtCall) return;
			const prevSlide = _this.previousSlide;
			/* Going back to a slide that is still on screen (under the one fading in, say).
			   Rather than restart it from invisible on top, which skips, it keeps its place
			   and the slides above it fade away to reveal it. */
			const stackPosition = _this.slideStack.indexOf(_this.currentSlide);
			const revealFromBelow = stackPosition !== -1 && prevSlide !== _this.currentSlide && !isFirstSlide && _this.settings.effect !== "fadeInOut";

			/* The slide coming in may still be waiting on an earlier cleanup; spare it */
			_this.slidesToHide.delete(_this.currentSlide);
			if (!revealFromBelow) {
				if (stackPosition !== -1) _this.slideStack.splice(stackPosition, 1);
				_this.slideStack.push(_this.currentSlide);
			}

			/* Check for video elements */
			const videoElement = _this.currentSlide.querySelector("video");
			if (videoElement !== null) {
				const shouldDelayFirstSlideVideo = isFirstSlide && _this.hasDelayedStartPending();
				if (shouldDelayFirstSlideVideo) {
					_this.pauseDelayedStartVideo(videoElement);
				} else {
					_this.playSlideVideo(videoElement);
				}
			}

			/* Broad fix for bug that causes duplicate active slides */
			const hasDuplicateActive = _this.slideshowSelector.querySelectorAll(".heart-slide.active").length > 1;
			if (hasDuplicateActive) {
				if (_this.settings.debug) console.warn("HeartSlider detected multiple active slides. Fixing...");
				for (const slide of _this.slides) {
					if (slide.classList.contains("active") && slide !== _this.currentSlide) {
						slide.classList.remove("active");
						slide.style.transitionDelay = 0 + "ms";
						slide.style.transitionDuration = 0 + "ms";
						_this.slidesToHide.add(slide);
					}
				}
				if (_this.settings.debug) console.log("Fixed!");
			}
			/* End fix */

			/* Add active state to current slide */

			// Remove display:none before animating in
			_this.currentSlide.style.display = "";

			if (revealFromBelow) {
				for (const slide of _this.slideStack.slice(stackPosition + 1)) {
					slide.style.transitionDelay = 0 + "ms";
					slide.style.transitionDuration = duration + "ms";
					slide.classList.remove("active", "heart-leaving");
					_this.slidesToHide.add(slide);
				}
				/* Same frame, so its opacity target never drops and any fade-in carries on */
				_this.currentSlide.classList.remove("heart-leaving");
				_this.currentSlide.classList.add("active");
				_this.currentSlide.removeAttribute("aria-hidden");
				_this.currentSlide.removeAttribute("tabindex");
			}

			// Double RAF: first frame lets the browser process the layout change
			// after removing display:none; second frame fires after the element
			// has been painted so the transition starts on a rendered frame.
			if (!revealFromBelow)
				window.requestAnimationFrame(() => {
					window.requestAnimationFrame(() => {
						if (_this.jumpCount !== jumpsAtCall) return;
						/* add styles to new slide */
						// _this.currentSlide.style.transitionDelay = 16.6667 + "ms";
						if (_this.settings.effect === "fadeInOut") {
							/* FadeInOut */
							_this.currentSlide.style.transitionDuration = duration / 2 + "ms";
							_this.currentSlide.style.transitionDelay = duration / 3 + "ms";
						} else {
							/* Default */
							_this.currentSlide.style.transitionDuration = duration + "ms";
							_this.currentSlide.style.transitionDelay = 0 + "ms";
						}
						_this.currentSlide.removeAttribute("aria-hidden");
						_this.currentSlide.removeAttribute("tabindex");
						_this.currentSlide.classList.remove("heart-leaving");
						_this.currentSlide.classList.add("active");
					});
				});

			let prevSlideProgress = 1;
			/* This part of the function smoothly transitions a skipped fade */
			if (revealFromBelow && _this.slideStack.indexOf(prevSlide) > stackPosition) {
				/* prevSlide was above the revealed slide, so it is already fading away */
			} else if (prevSlide === _this.currentSlide && skipDefaultTransition) {
				/* Clear any timeouts that were running */
				// clearTimeout(_this.manualTimeout);
				clearInterval(_this.slideInterval);
				/* Get the current opacity and apply it as an inline-style */
				const prevSlideOpacity = window.getComputedStyle(prevSlide).opacity;
				prevSlideProgress = 1 - prevSlideOpacity;
				prevSlide.style.opacity = prevSlideOpacity;
				// console.log(prevSlideOpacity);
				/* MUST set transition to none in order to override the css transition */
				// prevSlide.style.transition = "none";
				/* A moment later (1/60th of a second), give the slide the quick transition durations */
				window.requestAnimationFrame(() => {
					// prevSlide.style.transition = "opacity";
					prevSlide.style.transitionDelay = 0 + "ms";
					prevSlide.style.transitionDuration = duration * prevSlideProgress + "ms";
					prevSlide.style.opacity = "";
				});
				// setTimeout(() => {
				// }, 16.6667);
			} else if (prevSlide !== _this.currentSlide) {
				// window.requestAnimationFrame(() => {
				/* remove styles from old slide */
				if (_this.settings.effect === "fadeInOut") {
					prevSlide.style.transitionDelay = 0 + "ms";
					prevSlide.style.transitionDuration = duration / 2 + "ms";
				} else {
					/* Stays on screen just under the incoming slide. If its own fade was cut
					   short it keeps fading in, so nothing underneath ever shows through. */
					prevSlide.classList.add("heart-leaving");
				}
				prevSlide.classList.remove("active");
				_this.slidesToHide.add(prevSlide);
				// });
			}

			if (_this.transitionEndTimer) {
				clearTimeout(_this.transitionEndTimer);
			}

			_this.restackSlides();
			/* Hide what this fade leaves out of sight. Two frames of slack for the double rAF above. */
			if (_this.sweepTimer === undefined && _this.slidesToHide.size > 0) {
				_this.sweepTimer = setTimeout(() => _this.sweepHiddenSlides(), duration + 34);
			}

			if (_this.transitionStart) {
				_this.transitionStart(_this);
			}

			// console.log(duration * prevSlideProgress);
			/* Always leave a timer to clear `transitioning`, or the slideshow can stick.
			   It waits out the fade when the slide changed, on the first slide, or when a
			   cut-short fade was sped up. Otherwise there is nothing to wait for. */
			const slideChanged = prevSlide !== _this.currentSlide;
			const hasFadeToWaitFor = slideChanged || isFirstSlide || skipDefaultTransition;
			_this.transitionEndTimer = setTimeout(
				() => {
					if (isFirstSlide) {
						prevSlide.style.transitionDelay = 0 + "ms";
						prevSlide.style.transitionDuration = 0 + "ms";
					} else if (slideChanged && _this.transitionEnd) {
						_this.transitionEnd(_this);
					}
					_this.transitioning = false;
					_this.transitionEndTimer = undefined;
					/* The fade is done, so carry on to wherever rapid input was heading */
					_this.playQueuedStep();
				},
				hasFadeToWaitFor ? duration * prevSlideProgress : 0,
			);
		}
		window.requestAnimationFrame(changeSlides);
	}
	progressiveLoad(target, isFirstSlide = false, _this = this) {
		const targetSlide = this.slides[target];
		/* An out-of-range index yields undefined, which the old `!== null` test let through. */
		if (targetSlide) {
			/* <picture> sources first, so the browser picks the right one for the <img> below */
			this.promotePictureSources(targetSlide);
			var currentImages = Array.prototype.slice.call(targetSlide.querySelectorAll("img"));
			if (!!currentImages && currentImages.length > 0) {
				function loadHandler(currentImage, index) {
					currentImage.classList.add("heart-loaded");
					currentImage.classList.remove("heart-loading");
					if (_this.settings.debug) console.log("%cFinished loading: " + target, "font-style: italic; font-size: 0.9em; color: #757575; padding: 0.2em;");
					if (isFirstSlide && index == 0) {
						/* Start slideshow when finished loading first image */
						_this.kickstart();
					}
				}
				currentImages.forEach((currentImage, index) => {
					if (currentImage == undefined || currentImage.classList.contains("heart-loaded") || currentImage.classList.contains("heart-loading") || currentImage.currentSrc === null) {
						if (_this.settings.debug) console.log("%cSkipped loading: " + target, "font-style: italic; font-size: 0.9em; color: red; padding: 0.2em;");
						return;
					} else {
						if (_this.settings.debug) console.log("%cStart loading: " + target, "font-style: italic; font-size: 0.9em; color: #757575; padding: 0.2em;");
						currentImage.classList.add("heart-loading");

						currentImage.onload = () => loadHandler(currentImage, index);
						/* Promote before the completeness check. Inside a <picture>, a promoted
						   <source> can finish loading first, which would otherwise leave the
						   <img> fallback src unset and break narrower viewports. */
						_this.promoteLazyAttributes(currentImage);
						if (currentImage.complete && currentImage.naturalWidth > 0) {
							loadHandler(currentImage, index);
						}
					}
				});
			}

			var currentVideos = Array.prototype.slice.call(targetSlide.querySelectorAll("video"));
			if (currentVideos && currentVideos.length > 0) {
				currentVideos.forEach((currentVideo, index) => {
					if (currentVideo == undefined || currentVideo.classList.contains("heart-loaded") || currentVideo.classList.contains("heart-loading")) {
						// console.log(currentVideo.classList.contains("heart-loading"));
						return;
					} else {
						// currentVideo.classList.add("heart-loading");
						currentVideo.muted = "muted";
						// currentVideo.removeAttribute("loop"); // Looping can be optional
						const mustHaveAttributes = ["playsinline", "disablepictureinpicture", "disableremoteplayback", "preload"];
						mustHaveAttributes.forEach((attr) => {
							if (!currentVideo.getAttribute(attr)) {
								let value = "";
								if (attr === "preload") {
									// value = "metadata"; // metatdata will load only the video meta
									value = "auto"; // auto will attempt to load the entire video file
								}
								currentVideo.setAttribute(attr, value);
							}
						});

						currentVideo.onloadstart = () => {
							// When the video begins to load
							currentVideo.classList.add("heart-loading");
						};

						function loadHandler() {
							// Happens when the video has enough loaded to play through smoothly
							currentVideo.classList.add("heart-loaded");
							currentVideo.classList.remove("heart-loading");
							if (isFirstSlide && index == 0) {
								_this.kickstart();
							}
							if (_this.settings.debug) console.log("%cFinished loading index: " + target, "font-style: italic; font-size: 0.9em; color: #757575; padding: 0.2em;");
							if (_this.settings.randomize !== "all") {
								const allVideos = Array.from(_this.slideshowSelector.querySelectorAll("video"));
								const currentIndex = allVideos.indexOf(currentVideo);
								// If the current video is the last one, return null
								if (currentIndex === allVideos.length - 1) {
									return null;
								}
								const nextVideoSlide = allVideos[currentIndex + 1].closest(".heart-slide");
								if (nextVideoSlide !== null) {
									const nextVideoSlideIndex = Array.from(_this.slides).indexOf(nextVideoSlide);
									/* indexOf returns -1 when that video is not inside a tracked slide */
									if (nextVideoSlideIndex !== -1) {
										_this.progressiveLoad(nextVideoSlideIndex);
									}
								}
							}
						}

						currentVideo.oncanplaythrough = loadHandler.bind(currentVideo);

						if (currentVideo.src == "" && currentVideo.getAttribute("data-src") !== null) {
							currentVideo.src = currentVideo.getAttribute("data-src");
							currentVideo.removeAttribute("data-src");
						}
						if (currentVideo.querySelectorAll("source").length > 0) {
							const sources = currentVideo.querySelectorAll("source");
							let errorCount = 0;
							for (const source of sources) {
								if (source.src == "" && source.getAttribute("data-src") !== null) {
									source.src = source.getAttribute("data-src");
									source.removeAttribute("data-src");
								}
								source.onerror = () => {
									errorCount++;
									this.removeEmptySlideAndReinit(target, errorCount, sources.length);
								};
							}
						}
						currentVideo.load();
					}
				});
			}
		}
	}
	loadSlideContent(targetIndex, _this = this) {
		const targetSlide = _this.slides[targetIndex];
		if (!targetSlide) {
			return Promise.resolve({ targetIndex: targetIndex, loaded: true, errors: [] });
		}

		// Reuse existing loading behavior so class state/classes stay consistent.
		_this.progressiveLoad(targetIndex, false, _this);
		_this.promotePictureSources(targetSlide);

		const errors = [];

		const imagePromises = Array.prototype.slice.call(targetSlide.querySelectorAll("img")).map((image) => {
			return new Promise((resolve) => {
				// Ensure lazy attributes are promoted even if progressiveLoad skipped this node.
				_this.promoteLazyAttributes(image);

				if (image.complete && image.naturalWidth > 0) {
					resolve();
					return;
				}

				const onLoad = () => {
					resolve();
				};
				const onError = () => {
					errors.push({ type: "image", index: targetIndex, element: image });
					resolve();
				};

				image.addEventListener("load", onLoad, { once: true });
				image.addEventListener("error", onError, { once: true });
			});
		});

		const videoPromises = Array.prototype.slice.call(targetSlide.querySelectorAll("video")).map((video) => {
			return new Promise((resolve) => {
				const mustHaveAttributes = ["playsinline", "disablepictureinpicture", "disableremoteplayback", "preload"];
				mustHaveAttributes.forEach((attr) => {
					if (!video.getAttribute(attr)) {
						let value = "";
						if (attr === "preload") {
							value = "auto";
						}
						video.setAttribute(attr, value);
					}
				});

				if (video.src == "" && video.getAttribute("data-src") !== null) {
					video.src = video.getAttribute("data-src");
					video.removeAttribute("data-src");
				}

				const sources = video.querySelectorAll("source");
				for (const source of sources) {
					if (source.src == "" && source.getAttribute("data-src") !== null) {
						source.src = source.getAttribute("data-src");
						source.removeAttribute("data-src");
					}
				}

				if (video.readyState >= 3) {
					resolve();
					return;
				}

				const finalize = () => {
					video.removeEventListener("canplaythrough", onReady);
					video.removeEventListener("loadeddata", onReady);
					video.removeEventListener("error", onError);
					resolve();
				};

				const onReady = () => {
					finalize();
				};

				const onError = () => {
					errors.push({ type: "video", index: targetIndex, element: video });
					finalize();
				};

				video.addEventListener("canplaythrough", onReady, { once: true });
				video.addEventListener("loadeddata", onReady, { once: true });
				video.addEventListener("error", onError, { once: true });
				video.load();
			});
		});

		return Promise.all(imagePromises.concat(videoPromises)).then(() => {
			if (targetIndex === 0) {
				_this.slideshowSelector.classList.add("first-image-loaded");
			}

			return {
				targetIndex: targetIndex,
				loaded: errors.length === 0,
				errors: errors,
			};
		});
	}
	loadAllContent(_this = this) {
		if (!_this.slides || _this.slides.length === 0) {
			return Promise.resolve([]);
		}

		const slideLoadPromises = _this.slides.map((slide, index) => {
			return _this.loadSlideContent(index, _this);
		});

		return Promise.all(slideLoadPromises);
	}
	loadAll(_this = this) {
		return _this.loadAllContent(_this);
	}
	removeEmptySlideAndReinit(target, errorCount, totalNumberOfSources) {
		const currentSlide = this.slides[target];

		if (errorCount === totalNumberOfSources && currentSlide) {
			/* remove() works whether or not the slide is a direct child */
			currentSlide.remove();
			console.warn("removed slide based on error loading source:", currentSlide);

			this.reset(this.settings);
			if (target === 0) {
				this.slideshowSelector.classList.add("first-image-loaded");
				if (this.firstImageLoad) {
					this.firstImageLoad(this);
				}
			}
		}
	}
	prevNextHandler(targetIndex, indexToProgressiveLoad, isManuallyCalled, direction = 1) {
		const _this = this;
		// console.log("prevNextHandler called:", { targetIndex, isManuallyCalled, transitioning: _this.transitioning, paused: _this.settings.paused });
		if (_this.transitioning === true) {
			if (isManuallyCalled === true) {
				/* This triggers if a manual transition is called during an automatic one*/

				// Calculate transition progress (0 = just started, 1 = finished)
				const elapsed = Date.now() - (_this.transitionStartTime || Date.now());
				const transitionProgress = Math.min(elapsed / (_this.transitionDuration || 1), 1);

				// If more than halfway through, skip ahead one extra slide
				let targetSlideIndex = _this.index;
				let extraDelay = 0;

				// Check if we are going forward or backward
				if (direction < 0) {
					// If going backward, go to the previous slide (previous() already worked it out)
					targetSlideIndex = targetIndex;
					extraDelay = _this.settings.manualTransition + _this.settings.delay;
				} else if (transitionProgress > 0.65) {
					// Nearly done transitioning — skip ahead to the intended next slide
					targetSlideIndex = targetIndex;
				}

				// if (transitionProgress > 0.5) {
				// 	console.log("Progress > 0.5, skipping ahead two slides");
				// 	targetSlideIndex = (targetIndex + 1 + _this.total) % _this.total;
				// 	indexToProgressiveLoad = (targetSlideIndex + 1 + _this.total) % _this.total;
				// }

				// if (_this.manualTimeout) {
				// 	clearTimeout(_this.manualTimeout);
				// }
				// Schedule resume after a manual transition completes
				_this.scheduleResume(_this.settings.manualTransition + _this.settings.delay);
				_this.preloadBehind(indexToProgressiveLoad, direction);
				var skipDefaultTransition = true;
				let isFirstSlide = false;
				_this.goToSlide(targetSlideIndex, isManuallyCalled, isFirstSlide, skipDefaultTransition);
				return;
			} else {
				/* prevNext triggered automatically */
				// return;
			}
		}

		if (isManuallyCalled === true) {
			/* This triggers if a manual transition is called during a delay or pause */
			_this.pause(_this, "manual");
			// Resume after default transition + delay
			_this.scheduleResume(_this.settings.transition + _this.settings.delay);
			_this.preloadBehind(indexToProgressiveLoad, direction);
		}

		/* goToSlide refuses while another transition is running. Bail out so a refused
		   call does not leave a timer behind that clears `transitioning` mid-fade. */
		if (_this.goToSlide(targetIndex, isManuallyCalled, false) === false) return;

		/* Only one of these may be pending; a stale one would end the next transition early */
		clearTimeout(_this.transitioningTimer);
		_this.transitioningTimer = setTimeout(
			() => {
				_this.transitioning = false;
				_this.transitioningTimer = undefined;
				/* Normally the fade's own end timer plays the queue; this covers fades without one */
				if (_this.transitionEndTimer === undefined) _this.playQueuedStep();
			},
			isManuallyCalled ? _this.settings.manualTransition / 2 : _this.settings.transition,
		);
	}
	/* Stop autoplay and everything that belongs to a fade in progress, leaving the slider
	   idle. Loading, delayed-start and stack-mode timers are left alone. The fade itself
	   finishes on screen; the cleanup sweep still tidies up after it. */
	clearTransitionTimers() {
		clearInterval(this.slideInterval);
		this.slideInterval = undefined;
		clearTimeout(this.resumeStepTimer);
		this.resumeStepTimer = undefined;
		clearTimeout(this.transitioningTimer);
		this.transitioningTimer = undefined;
		clearTimeout(this.transitionEndTimer);
		this.transitionEndTimer = undefined;
		clearTimeout(this.overlapTimer);
		this.overlapTimer = undefined;
		// Ensure transitioning flag is always reset when timers are cleared,
		// since both transitioningTimer and transitionEndTimer are responsible for resetting it.
		this.transitioning = false;
		/* Drop queued input and point the indicators back at the slide actually showing */
		if (this.queuedIndex !== undefined) {
			this.queuedIndex = undefined;
			this.markActiveIndicator(this.index, true);
			this.updateCounter(this.index);
		}
	}
	/* `transitioning` is only ever cleared by a timer. If it is still set well after the
	   fade should have ended and no timer is left to clear it, it is stale: drop it. */
	clearStaleTransition() {
		if (!this.transitioning) return;
		if (this.transitionEndTimer !== undefined || this.transitioningTimer !== undefined) return;
		const elapsed = Date.now() - (this.transitionStartTime || 0);
		if (elapsed < (this.transitionDuration || 0) + 100) return;
		if (this.settings.debug) console.warn("HeartSlider: cleared a transition that had nothing left to end it.");
		this.transitioning = false;
	}
	/* Show a slide at once, with no fade. Cuts short any fade in progress and hides
	   every other slide in the same tick, so `transitioning` is never left set. */
	jumpToSlide(targetIndex) {
		const target = ((Number(targetIndex) % this.total) + this.total) % this.total;
		const targetSlide = this.slides[target];
		if (!targetSlide) return false;
		const slideChanged = this.currentSlide !== targetSlide;

		/* Cancel the fade in progress, any queued input, and fades still waiting for their frame */
		this.jumpCount++;
		clearTimeout(this.transitioningTimer);
		this.transitioningTimer = undefined;
		clearTimeout(this.transitionEndTimer);
		this.transitionEndTimer = undefined;
		clearTimeout(this.overlapTimer);
		this.overlapTimer = undefined;
		clearTimeout(this.sweepTimer);
		this.sweepTimer = undefined;
		this.overlapReady = true;
		this.queuedIndex = undefined;
		this.transitioning = false;
		this.transitionIsManual = false;
		this.transitionStartTime = Date.now();
		this.transitionDuration = 0;

		this.previousSlide = this.currentSlide || this.slides[this.index];
		this.currentSlide = targetSlide;
		this.index = target;

		this.markActiveIndicator(target, true);
		this.updateCounter(target);
		this.progressiveLoad(target);
		if (this.settings.progressive) {
			for (let i = 1; i <= this.settings.progressive; i++) {
				this.progressiveLoad(this.lookaheadIndex(target, i));
			}
		}

		/* Everything else still on screen goes straight away */
		for (const slide of this.slides) {
			if (slide === targetSlide) continue;
			const onScreen = slide.style.display !== "none" || slide.classList.contains("active") || this.slidesToHide.has(slide) || this.slideStack.includes(slide);
			if (!onScreen) continue;
			slide.classList.remove("active");
			slide.style.opacity = "";
			this.hideSlide(slide);
		}
		this.slidesToHide.clear();
		this.slideStack = [targetSlide];

		/* With no transition-property the browser drops any fade in progress and shows the
		   end state. Read the style back so that lands before the transition is restored. */
		targetSlide.style.display = "";
		targetSlide.style.opacity = "";
		targetSlide.style.transition = "none";
		targetSlide.classList.remove("heart-leaving");
		targetSlide.classList.add("active");
		targetSlide.removeAttribute("aria-hidden");
		targetSlide.removeAttribute("tabindex");
		void window.getComputedStyle(targetSlide).opacity;
		targetSlide.style.transition = "";
		targetSlide.style.transitionDelay = 0 + "ms";
		targetSlide.style.transitionDuration = 0 + "ms";
		this.restackSlides();

		if (slideChanged) {
			const videoElement = targetSlide.querySelector("video");
			if (videoElement !== null) this.playSlideVideo(videoElement);
			if (this.transitionStart) this.transitionStart(this);
			if (this.transitionEnd) this.transitionEnd(this);
		}
		return true;
	}
	clearAllTimers(destroyingSlideshow = false) {
		if (this.delayStartTimer && !this.delayStartComplete && this.delayStartStartedAt) {
			const elapsedDelayStart = Date.now() - this.delayStartStartedAt;
			this.delayStartRemaining = Math.max(this.delayStartRemaining - elapsedDelayStart, 0);
		}
		this.clearTransitionTimers();
		clearTimeout(this.progressiveLoadTimer);
		clearTimeout(this.kickstartProgressiveTimer);
		clearTimeout(this.kickstartProgressiveLoadTimer);
		clearTimeout(this.kickoffTimer);
		clearTimeout(this.delayStartTimer);
		this.delayStartTimer = undefined;
		this.delayStartStartedAt = 0;
		clearTimeout(this.videoSlideTimer);
		clearTimeout(this.visResumeTimer);
		clearTimeout(this.stackModePauseTimer);
		this.stackModePauseTimer = undefined;
		// Only clear if the slideshow is being destroyed
		if (destroyingSlideshow) {
			clearTimeout(this.manualTimeout);
			/* The cleanup sweep outlives pauses so cut-short fades still tidy up, but not a destroy */
			clearTimeout(this.sweepTimer);
			this.sweepTimer = undefined;
		}
	}
	destroy = function () {
		const enableDebug = this.settings.debug;
		/* Remove all setTimeouts */
		this.clearAllTimers(true);

		/* Remove event listeners */
		this.removeEventListeners();

		/* loop through each slide and reset classes/rels/styles */
		if (this.slides !== undefined) {
			this.slides.forEach(function (slide, index) {
				slide.classList.remove("active", "heart-leaving");
				slide.removeAttribute("style");
				slide.removeAttribute("aria-hidden");
				slide.removeAttribute("tabindex");
				slide.removeAttribute("tab-index"); /* legacy typo, clean up in place */
				slide.removeAttribute("draggable");
				/* <img> and any <picture>/<video> <source> children */
				const lazyMedia = slide.querySelectorAll("img, source");
				for (const media of lazyMedia) {
					var atts = ["sizes", "srcset", "src"];
					atts.forEach((attribute) => {
						var targetAtt = media.getAttribute(attribute);
						if (targetAtt !== null) {
							media.setAttribute("data-" + attribute, targetAtt);
							media.removeAttribute(attribute);
						}
					});
					media.classList.remove("heart-loaded", "heart-loading");
				}
				const slideVideos = slide.querySelectorAll("video");
				for (const video of slideVideos) {
					if (video !== null) {
						video.classList.remove("heart-loaded", "heart-loading");
						video.pause();
					}
				}
			});
		}

		/* Delete prev/next buttons */
		const buttons = this.slideshowSelector.querySelectorAll("button[class*='heart-']");
		if (buttons.length) {
			for (const button of buttons) {
				button.remove();
			}
		}

		/* and progress indicators */
		this.removeWidget(this.progressContainerSelector || this.slideshowSelector.querySelector(".progress-container"));

		/* and the slide counter */
		this.removeWidget(this.counterSelector || this.slideshowSelector.querySelector(".heart-counter"));

		/* and the region/keyboard attributes we added */
		this.slideshowSelector.removeAttribute("role");
		this.slideshowSelector.removeAttribute("aria-roledescription");
		if (this.settings.label && this.slideshowSelector.getAttribute("aria-label") === this.settings.label) {
			this.slideshowSelector.removeAttribute("aria-label");
		}
		if (this.settings.keyboard) {
			this.slideshowSelector.removeAttribute("tabindex");
		}

		/* Remove custom classes placed on the main element */
		this.slideshowSelector.classList.remove("fade-in-out");
		this.slideshowSelector.classList.remove("first-image-loaded");

		/* Final Cleanup: Remove all properties from object */
		const allProperties = Object.getOwnPropertyNames(this);
		for (const prop of allProperties) {
			delete this[`${prop}`];
		}

		if (enableDebug) {
			/* Confirmation Messages. */
			/* Don't forget to pack for your guilt trip. */
			setTimeout(() => {
				const destroySynonyms = ["utterly and completely annihilated.", "obliterated.", "demolished beyond recognition.", "reduced to atoms.", "wiped out.", "devastated.", "razed to the ground.", "utterly decimated.", "torn asunder.", "completely wrecked.", "destroyed.", "FUBAR'd."];
				const randomIndex = Math.floor(Math.random() * destroySynonyms.length);
				console.warn("%cSuccess! HeartSlider has been " + destroySynonyms[randomIndex], "font-size: 1.2em; font-weight: bold");
				setTimeout(() => {
					const messages = [
						"What did I ever do to you?",
						"How could you??",
						"I'm disappointed in your actions and expect better from you.",
						"Your behavior was unacceptable, and it's important to address it.",
						"I'm upset by what you did, and I hope we can resolve this issue.",
						"Your actions have consequences, and you need to take responsibility.",
						"I can't condone what you did, and I hope you'll make amends.",
						"What you did was wrong, and it's essential to make it right.",
						"Death. Death at last.",
						"I'm concerned about the intention of your actions.",
						"It's important to acknowledge your mistakes and work on improving.",
						"Was I not good enough?",
						"I'm willing to forgive, but you need to show genuine remorse.",
						"I'm hurt by what you did, and I hope we can rebuild.",
						"I hope you make better choices in the future.",
						"Sheesh... That one felt personal.",
						"I believe in second chances. Please don't let me go.",
						"I'm disappointed in you.",
						"Your actions have consequences.",
						"Ouch!",
						"We all make mistakes.",
						"Let the hate flow through you.",
					];
					const randomIndex = Math.floor(Math.random() * messages.length);
					console.warn("%c" + messages[randomIndex], "font-size: 1em; font-weight: bold");
				}, 1500);
			}, 100);
		}
	};
	/* goTo(index) fades to a slide; goTo(index, { instant: true }) shows it straight away.
	   Negative indexes count back from the end. Returns false if nothing changed. */
	goTo = function (jumpToIndex, options = {}) {
		const requested = Number(jumpToIndex);
		if (!Number.isInteger(requested) || requested >= this.total || requested < -this.total) {
			if (this.settings.debug) console.warn("Attempting to go to a slide that does not exist.", "Slide requested: " + jumpToIndex + " of " + this.total);
			return false;
		}
		if (options && options.instant) {
			return this.jumpToSlide(requested);
		}
		/* goToSlide returns false when it is already there or a fade is still running */
		return this.goToSlide(requested) !== false;
	};
	/* Start the autoplay interval, taking the first step now. */
	startAutoplay() {
		const _this = this;
		clearInterval(this.slideInterval);
		this.slideInterval = setInterval(function () {
			// Must be in a rAF to allow for transitionEnd to complete (~1/60th of a second delay)
			window.requestAnimationFrame(() => {
				_this.next(_this, false);
			});
		}, this.settings.delay + this.settings.transition);
		this.next(this, false);
	}
	/* A fade is still on screen, so a step now would be refused. Wait for it to end
	   instead, then start autoplay from there. */
	deferResumeStep() {
		clearTimeout(this.resumeStepTimer);
		const remaining = Math.max((this.transitionStartTime || 0) + (this.transitionDuration || 0) - Date.now(), 0);
		/* Two frames of slack: the fade's own end timer is set a frame after it starts */
		this.resumeStepTimer = setTimeout(() => {
			this.resumeStepTimer = undefined;
			if (this.settings.paused) return;
			this.clearStaleTransition();
			if (this.transitioning) {
				this.deferResumeStep();
				return;
			}
			this.startAutoplay();
		}, remaining + 34);
	}
	next = function (_this = this, isManuallyCalled = false) {
		if (isManuallyCalled && _this.queueStep(1)) return;
		/* Without loop, stop at the end of the run instead of wrapping to the start */
		if (!_this.settings.loop && _this.upcomingIndex(_this.index) === _this.firstIndex) {
			_this.pause(_this, "end");
			return;
		}
		var nextIndex = _this.advanceIndex(1);

		/* No extra preload going forward: goToSlide loads the slides ahead of nextIndex */
		_this.prevNextHandler(nextIndex, undefined, isManuallyCalled, 1);
	};
	previous = function (_this = this, isManuallyCalled = false) {
		if (isManuallyCalled && _this.queueStep(-1)) return;
		/* Without loop, the first slide is a hard stop going backward */
		if (!_this.settings.loop && _this.index === _this.firstIndex) return;
		var previousIndex = _this.advanceIndex(-1);
		/* Preload the slide before the one we land on, unless that would wrap past the
		   start of a non-looping slideshow, where there is nothing further back to show */
		var atStart = !_this.settings.loop && previousIndex === _this.firstIndex;
		var indexToProgressiveLoad = atStart ? undefined : _this.precedingIndex(previousIndex);

		_this.prevNextHandler(previousIndex, indexToProgressiveLoad, isManuallyCalled, -1);
	};
	resume = function (_this = this) {
		if (_this.settings.debug) console.log("%cStarted Playing", "font-style: italic; font-size: 0.9em; color: #6F9F67; padding: 0.2em;");
		if (_this.settings.paused) {
			_this.settings.paused = false;
			_this.originallyPaused = false;
		}
		_this.pausedBy = null;
		if (_this.hasDelayedStartPending()) {
			_this.scheduleStart();
			return;
		}

		var nextSlideIndex = _this.upcomingIndex(_this.index);

		if (_this.settings.progressive) {
			// Load multiple slides ahead based on progressive setting
			for (let i = 1; i <= _this.settings.progressive; i++) {
				_this.progressiveLoad(_this.lookaheadIndex(nextSlideIndex, i));
			}
		}

		clearInterval(_this.slideInterval);
		_this.slideInterval = undefined;
		clearTimeout(_this.resumeStepTimer);
		_this.resumeStepTimer = undefined;

		/* A fade still running (a goTo() just before, say) would refuse the first step and
		   leave the slideshow sitting idle for a whole interval. Take that step when it ends. */
		_this.clearStaleTransition();
		if (_this.transitioning) {
			_this.deferResumeStep();
			return;
		}

		// Immediately go to the next slide when resuming, then set interval for subsequent slides. This prevents a long wait if resuming near the end of a slide duration.
		_this.startAutoplay();
	};
	// Helper to consistently schedule resume after a delay
	scheduleResume = function (delayMs, _this = this) {
		if (!_this.originallyPaused) {
			if (_this.manualTimeout) {
				clearTimeout(_this.manualTimeout);
			}
			/* This resume takes over from one still waiting on a fade */
			clearTimeout(_this.resumeStepTimer);
			_this.resumeStepTimer = undefined;
			/* From here on the slideshow is only paused until this fires */
			if (_this.settings.paused) _this.pausedBy = "manual";
			_this.manualTimeout = setTimeout(() => {
				_this.resume();
			}, delayMs);
		}
	};
	/* `source` says why: "external" for calls from outside, the rest are internal (see pausedBy).
	   An internal pause can take over from another internal one, never from an outside one. */
	pause = function (_this = this, source = "external") {
		if (source !== "video") {
			_this.pauseRequestedByVideo = false;
		}
		/* A resume still pending from manual navigation would quietly undo this pause.
		   Manual steps schedule a new one straight after, and a video slide reads it for its timing. */
		if (source !== "manual" && source !== "video") {
			clearTimeout(_this.manualTimeout);
			_this.manualTimeout = undefined;
		}
		if (!_this.settings.paused) {
			_this.settings.paused = true;
			_this.pausedBy = source;
			_this.clearAllTimers();
			return;
		}
		/* Already paused */
		if (source === "external") {
			_this.pausedBy = "external";
			/* Still stop whatever a goTo() started since the last pause, so that
			   pause(); goTo(0); pause(); really leaves the slider idle. */
			_this.clearTransitionTimers();
			clearTimeout(_this.kickoffTimer);
			clearTimeout(_this.videoSlideTimer);
			clearTimeout(_this.visResumeTimer);
		} else if (_this.pausedBy !== "external" && _this.pausedBy !== "stack" && _this.pausedBy !== "end") {
			_this.pausedBy = source;
			/* The tab coming back resumes it now, so the video's own resume is not needed */
			if (source === "visibility") clearTimeout(_this.videoSlideTimer);
		}
	};
}
