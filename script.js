/**
 * WEDDING INVITATION INTERACTIVE CONTROLLER
 * Gisser & Marialyn - Light Blue & Metallic Gold Luxury Edition
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const sceneContainer = document.querySelector('.scene-container');
  const envelopeWrapper = document.getElementById('envelope-wrapper');
  const envelope = document.getElementById('envelope');
  const waxSeal = document.getElementById('wax-seal');
  const resealBtn = document.getElementById('reseal-btn');
  const soundBtn = document.getElementById('sound-btn');
  const rsvpModal = document.getElementById('rsvp-modal');
  const openRsvpBtn = document.getElementById('open-rsvp-btn');
  const closeRsvpBtn = document.getElementById('close-rsvp-btn');
  const rsvpForm = document.getElementById('rsvp-form');
  const rsvpSuccess = document.getElementById('rsvp-success');
  const doneRsvpBtn = document.getElementById('done-rsvp-btn');
  const calendarBtn = document.getElementById('calendar-btn');
  const locationBtn = document.getElementById('location-btn');
  const attendanceRadios = document.querySelectorAll('input[name="attendance"]');
  const guestsCountGroup = document.getElementById('guests-count-group');

  let isAudioEnabled = true;
  let audioCtx = null;

  // ========================================================
  // 1. WEDDING THEME MUSIC ("Libu-Libong Buwan" - Kyle Raphael)
  //    & SYNTHESIZED HARP CHIME (Web Audio API)
  // ========================================================
  const YT_VIDEO_ID = 'fnpPPJlCa6Q';
  const CHORUS_START = 47;  // "At kahit madalas na tayong 'di magkasunduan..."
  const CHORUS_END = 120;   // Ends cleanly after "Mahal, ikaw ang uuwian"
  let ytPlayer = null;
  let isPlayerReady = false;
  let isMusicPlaying = false;
  let isMutedAutoplay = false;
  let pendingPlay = false;
  let playTimeoutTimer = null;
  let chorusLoopTimer = null;
  let hasShownFileNotice = false;
  let userTriggeredMusic = false;
  let gestureListenersAttached = false;

  function enforceChorusBounds(player) {
    if (!player || typeof player.getCurrentTime !== 'function') return;
    try {
      const t = player.getCurrentTime();
      if (t < CHORUS_START - 0.6 || t >= CHORUS_END - 0.3) {
        player.seekTo(CHORUS_START, true);
      }
    } catch (e) {}
  }

  function startChorusLoopWatcher() {
    clearInterval(chorusLoopTimer);
    chorusLoopTimer = setInterval(() => {
      if (ytPlayer && isPlayerReady && isMusicPlaying) {
        enforceChorusBounds(ytPlayer);
      }
    }, 250);
  }

  function stopChorusLoopWatcher() {
    clearInterval(chorusLoopTimer);
    chorusLoopTimer = null;
  }

  const toastEl = document.getElementById('toast');
  const toastTextEl = document.getElementById('toast-text');
  let toastHideTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    if (toastTextEl) toastTextEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastHideTimer);
    toastHideTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 4200);
  }

  function updateSoundUI(playing, loading = false) {
    isMusicPlaying = playing;
    if (!soundBtn) return;
    const icon = soundBtn.querySelector('i');
    const tooltip = soundBtn.querySelector('.sound-tooltip');
    const artistEl = soundBtn.querySelector('.sound-song-artist');

    const audiblePlaying = playing && !isMutedAutoplay;
    soundBtn.classList.toggle('is-playing', audiblePlaying);
    soundBtn.classList.toggle('is-muted', !isAudioEnabled);
    soundBtn.classList.toggle('needs-interaction', isAudioEnabled && !audiblePlaying);

    if (!isAudioEnabled) {
      if (icon) icon.className = 'fa-solid fa-volume-xmark';
      if (tooltip) tooltip.textContent = 'Tap to Play Music';
      if (artistEl) artistEl.textContent = 'Kyle Raphael';
    } else if (audiblePlaying) {
      if (icon) icon.className = 'fa-solid fa-music';
      if (tooltip) tooltip.textContent = 'Now Playing • Tap to Pause';
      if (artistEl) artistEl.textContent = 'Kyle Raphael';
      removeGestureUnlockListeners();
    } else if (isMutedAutoplay) {
      if (icon) icon.className = 'fa-solid fa-volume-low';
      if (tooltip) tooltip.textContent = 'Tap Anywhere for Sound';
      if (artistEl) artistEl.textContent = 'Tap for sound';
    } else if (loading) {
      if (icon) icon.className = 'fa-solid fa-spinner fa-spin';
      if (tooltip) tooltip.textContent = 'Starting Music...';
      if (artistEl) artistEl.textContent = 'Kyle Raphael';
    } else {
      if (icon) icon.className = 'fa-solid fa-play';
      if (tooltip) tooltip.textContent = 'Tap to Play Music';
      if (artistEl) artistEl.textContent = 'Kyle Raphael';
    }
  }

  function playBackgroundMusic(fromMusicBtn = false) {
    if (!isAudioEnabled) return;
    userTriggeredMusic = true;

    if (window.location.protocol === 'file:') {
      updateSoundUI(false);
      if (!hasShownFileNotice || fromMusicBtn) {
        hasShownFileNotice = true;
        showToast('YouTube music requires http:// (Live Server / Vercel) instead of file://');
      }
      return;
    }

    pendingPlay = true;
    clearTimeout(playTimeoutTimer);

    if (ytPlayer && isPlayerReady) {
      try {
        isMutedAutoplay = false;
        enforceChorusBounds(ytPlayer);
        ytPlayer.unMute();
        ytPlayer.setVolume(80);
        ytPlayer.playVideo();
        updateSoundUI(false, true);
        playTimeoutTimer = setTimeout(() => {
          if ((!isMusicPlaying || isMutedAutoplay) && isAudioEnabled) {
            updateSoundUI(false);
            if (!fromMusicBtn) {
              showToast('Tap the music pill at top-right to play Libu-Libong Buwan');
            }
          }
        }, 2500);
      } catch (err) {
        console.warn('Unable to start background music:', err);
        updateSoundUI(false);
      }
    } else {
      updateSoundUI(false, true);
      playTimeoutTimer = setTimeout(() => {
        if (!isMusicPlaying && isAudioEnabled) {
          updateSoundUI(false);
        }
      }, 4000);
    }
  }

  function pauseBackgroundMusic() {
    pendingPlay = false;
    isMutedAutoplay = false;
    clearTimeout(playTimeoutTimer);
    stopChorusLoopWatcher();
    removeGestureUnlockListeners();
    if (ytPlayer && isPlayerReady) {
      try {
        ytPlayer.pauseVideo();
      } catch (err) {
        console.warn('Unable to pause background music:', err);
      }
    }
    updateSoundUI(false);
  }

  // Unmute / start playback on the first valid tap/click/keypress anywhere on the page
  // (browsers block unmuted autoplay before the first user interaction)
  function unlockAudioOnFirstGesture(e) {
    if (!isAudioEnabled) return;
    if (soundBtn && soundBtn.contains(e.target)) return;
    if (window.location.protocol === 'file:') return;
    if (isMusicPlaying && !isMutedAutoplay) {
      removeGestureUnlockListeners();
      return;
    }

    userTriggeredMusic = true;
    initAudioContext();

    if (ytPlayer && isPlayerReady) {
      try {
        isMutedAutoplay = false;
        enforceChorusBounds(ytPlayer);
        ytPlayer.unMute();
        ytPlayer.setVolume(80);
        ytPlayer.playVideo();
      } catch (
        err) {}
    } else {
      pendingPlay = true;
    }
  }

  function attachGestureUnlockListeners() {
    if (gestureListenersAttached) return;
    gestureListenersAttached = true;
    ['click', 'touchend', 'pointerdown', 'keydown'].forEach((evt) => {
      document.addEventListener(evt, unlockAudioOnFirstGesture, { capture: true, passive: true });
    });
  }

  function removeGestureUnlockListeners() {
    if (!gestureListenersAttached) return;
    gestureListenersAttached = false;
    ['click', 'touchend', 'pointerdown', 'keydown'].forEach((evt) => {
      document.removeEventListener(evt, unlockAudioOnFirstGesture, { capture: true });
    });
  }

  attachGestureUnlockListeners();

  // Load YouTube IFrame API safely without race conditions
  window.onYouTubeIframeAPIReady = () => {
    const playerMount = document.getElementById('yt-music-player');
    if (!playerMount || !window.YT || !window.YT.Player) return;

    const playerVars = {
      autoplay: 1,
      mute: 0,
      start: CHORUS_START,
      end: CHORUS_END,
      controls: 0,
      disablekb: 1,
      enablejsapi: 1,
      fs: 0,
      modestbranding: 1,
      playsinline: 1,
      rel: 0
    };

    if (window.location.protocol.startsWith('http')) {
      playerVars.origin = window.location.origin;
    }

    ytPlayer = new window.YT.Player('yt-music-player', {
      height: '140',
      width: '220',
      videoId: YT_VIDEO_ID,
      playerVars,
      events: {
        onReady: (event) => {
          isPlayerReady = true;
          try {
            const iframe = event.target.getIframe();
            if (iframe) {
              iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
            }
          } catch (e) {}

          if (!isAudioEnabled) return;

          // Attempt immediate unmuted autoplay at the chorus
          try {
            isMutedAutoplay = false;
            event.target.seekTo(CHORUS_START, true);
            event.target.unMute();
            event.target.setVolume(80);
            event.target.playVideo();
          } catch (e) {}

          // Verify after 800ms: if browser blocked unmuted autoplay, pre-buffer muted & unlock on first tap
          setTimeout(() => {
            if (!isAudioEnabled || userTriggeredMusic) return;
            try {
              const state = event.target.getPlayerState();
              const muted = Boolean(event.target.isMuted && event.target.isMuted());
              if (state === window.YT.PlayerState.PLAYING && !muted) {
                isMutedAutoplay = false;
                updateSoundUI(true);
                startChorusLoopWatcher();
              } else {
                isMutedAutoplay = true;
                event.target.seekTo(CHORUS_START, true);
                event.target.mute();
                event.target.playVideo();
                updateSoundUI(true);
              }
            } catch (e) {
              updateSoundUI(false);
            }
          }, 800);
        },
        onStateChange: (event) => {
          if (event.data === window.YT.PlayerState.PLAYING) {
            clearTimeout(playTimeoutTimer);
            pendingPlay = false;
            enforceChorusBounds(event.target);
            try {
              isMutedAutoplay = Boolean(event.target.isMuted && event.target.isMuted());
              if (!isMutedAutoplay) {
                event.target.setVolume(80);
              }
            } catch (e) {}
            updateSoundUI(true);
            startChorusLoopWatcher();
          } else if (event.data === window.YT.PlayerState.PAUSED) {
            stopChorusLoopWatcher();
            updateSoundUI(false);
          } else if (event.data === window.YT.PlayerState.ENDED) {
            if (isAudioEnabled) {
              event.target.seekTo(CHORUS_START, true);
              event.target.playVideo();
            } else {
              stopChorusLoopWatcher();
              updateSoundUI(false);
            }
          }
        },
        onError: (event) => {
          console.warn('YouTube player error:', event.data);
          clearTimeout(playTimeoutTimer);
          pendingPlay = false;
          isMutedAutoplay = false;
          updateSoundUI(false);
          if (userTriggeredMusic) {
            if (event.data === 101 || event.data === 150 || event.data === 153) {
              showToast('YouTube playback blocked in this environment (try Live Server or Vercel).');
            } else {
              showToast('Unable to stream music. Please check your internet connection.');
            }
          }
        }
      }
    });
  };

  (function loadYouTubeAPI() {
    if (window.YT && window.YT.Player) {
      window.onYouTubeIframeAPIReady();
      return;
    }
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    document.head.appendChild(tag);
  })();

  function initAudioContext() {
    try {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
          audioCtx = new AudioContext();
        }
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
    } catch (err) {
      console.warn('AudioContext not allowed yet:', err);
    }
  }

  // Play romantic celestial harp arpeggio when unsealing
  function playUnsealSound() {
    if (!isAudioEnabled) return;
    initAudioContext();
    if (!audioCtx) return;

    try {
      // Harp notes in D major pentatonic / celestial voicing: D4, F#4, A4, D5, F#5, A5
      const notes = [293.66, 369.99, 440.00, 587.33, 739.99, 880.00, 1174.66];
      const now = audioCtx.currentTime;

      notes.forEach((freq, index) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + index * 0.12);

        // Bell / harp chime envelope
        gain.gain.setValueAtTime(0.0001, now + index * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.2, now + index * 0.12 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.12 + 1.5);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(now + index * 0.12);
        osc.stop(now + index * 0.12 + 1.6);
      });
    } catch (err) {
      console.warn('Playback error:', err);
    }
  }

  // Music & Sound toggle button
  if (soundBtn) {
    updateSoundUI(false);
    soundBtn.addEventListener('click', () => {
      if (isMusicPlaying && !isMutedAutoplay) {
        isAudioEnabled = false;
        pauseBackgroundMusic();
      } else {
        isAudioEnabled = true;
        initAudioContext();
        playBackgroundMusic(true);
      }
    });
  }

  // ========================================================
  // 2. ENVELOPE OPEN / CLOSE SEQUENCER
  // ========================================================
  function adjustStageHeight() {
    const card = document.getElementById('invitation-card');
    const stage = document.getElementById('stage');
    if (card && stage && envelopeWrapper.classList.contains('is-open')) {
      const cardHeight = card.offsetHeight;
      const isMobile = window.innerWidth <= 600;
      const offset = isMobile ? 20 : 50;
      stage.style.minHeight = `${cardHeight - offset}px`;
    }
  }

  function openEnvelope() {
    if (envelopeWrapper.classList.contains('is-open')) return;

    initAudioContext();
    playUnsealSound();
    playBackgroundMusic();

    // Trigger open state
    envelopeWrapper.classList.add('is-open');
    if (sceneContainer) sceneContainer.classList.add('is-open');

    // Dynamically adjust stage height to accommodate full invitation letter
    setTimeout(adjustStageHeight, 50);
    setTimeout(adjustStageHeight, 400);
    setTimeout(adjustStageHeight, 1100);

    // Launch celebratory gold confetti burst
    setTimeout(() => {
      launchGoldConfetti();
    }, 700);
  }

  function closeEnvelope() {
    const stage = document.getElementById('stage');
    if (stage) stage.style.minHeight = '';
    envelopeWrapper.classList.remove('is-open');
    if (sceneContainer) sceneContainer.classList.remove('is-open');
  }

  window.addEventListener('resize', () => {
    if (envelopeWrapper && envelopeWrapper.classList.contains('is-open')) {
      adjustStageHeight();
    }
  });

  // Click on wax seal or envelope to open
  if (waxSeal) {
    waxSeal.addEventListener('click', (e) => {
      e.stopPropagation();
      openEnvelope();
    });
    waxSeal.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openEnvelope();
      }
    });
  }

  // Click on "CLICK TO OPEN" text/button below envelope
  const clickToOpenBtn = document.getElementById('click-to-open-btn');
  if (clickToOpenBtn) {
    clickToOpenBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openEnvelope();
    });
  }

  if (envelope) {
    envelope.addEventListener('click', (e) => {
      if (!envelopeWrapper.classList.contains('is-open')) {
        openEnvelope();
      }
    });
  }

  if (resealBtn) {
    resealBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeEnvelope();
    });
  }

  // ========================================================
  // 3. LIVE WEDDING COUNTDOWN TIMER
  // Target: December 22, 2026 09:00:00 (PHT)
  // ========================================================
  const weddingDate = new Date('2026-12-22T09:00:00').getTime();

  function updateCountdown() {
    const now = new Date().getTime();
    const distance = weddingDate - now;

    const daysEl = document.getElementById('days');
    const hoursEl = document.getElementById('hours');
    const minsEl = document.getElementById('mins');
    const secsEl = document.getElementById('secs');

    if (!daysEl || !hoursEl || !minsEl || !secsEl) return;

    if (distance <= 0) {
      daysEl.textContent = '00';
      hoursEl.textContent = '00';
      minsEl.textContent = '00';
      secsEl.textContent = '00';
      return;
    }

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((distance % (1000 * 60)) / 1000);

    daysEl.textContent = String(days).padStart(2, '0');
    hoursEl.textContent = String(hours).padStart(2, '0');
    minsEl.textContent = String(mins).padStart(2, '0');
    secsEl.textContent = String(secs).padStart(2, '0');
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // ========================================================
  // 4. RSVP MODAL INTERACTIONS
  // ========================================================
  if (openRsvpBtn && rsvpModal) {
    openRsvpBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      rsvpModal.classList.add('is-active');
    });
  }

  if (closeRsvpBtn && rsvpModal) {
    closeRsvpBtn.addEventListener('click', () => {
      rsvpModal.classList.remove('is-active');
    });
  }

  if (rsvpModal) {
    rsvpModal.addEventListener('click', (e) => {
      if (e.target === rsvpModal) {
        rsvpModal.classList.remove('is-active');
      }
    });
  }

  attendanceRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
      if (guestsCountGroup) {
        if (radio.value === 'decline') {
          guestsCountGroup.style.display = 'none';
        } else {
          guestsCountGroup.style.display = 'block';
        }
      }
    });
  });

  if (rsvpForm && rsvpSuccess) {
    rsvpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      rsvpForm.style.display = 'none';
      rsvpSuccess.classList.add('is-visible');
      launchGoldConfetti();
    });
  }

  if (doneRsvpBtn && rsvpModal && rsvpForm && rsvpSuccess) {
    doneRsvpBtn.addEventListener('click', () => {
      rsvpModal.classList.remove('is-active');
      setTimeout(() => {
        rsvpForm.reset();
        rsvpForm.style.display = 'block';
        rsvpSuccess.classList.remove('is-visible');
        if (guestsCountGroup) guestsCountGroup.style.display = 'block';
      }, 400);
    });
  }

  // Calendar Event Integration
  if (calendarBtn) {
    calendarBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const title = encodeURIComponent("Gisser & Marialyn's Wedding");
      const details = encodeURIComponent("Celebration of the Holy Matrimony & Reception of Gisser H. Buscado & Marialyn P. Barquin.\nVenue: Brgy. II Palampas, San Carlos City (Beside of NWTF Dungganon Branch)\nTime: 9:00 AM to 1:00 PM");
      const location = encodeURIComponent("Brgy. II Palampas, San Carlos City, Beside of NWTF Dungganon Branch");
      // Dec 22, 2026 9:00 AM to 1:00 PM PHT (UTC+8) -> 01:00 UTC to 05:00 UTC
      const dates = "20261222T010000Z/20261222T050000Z";
      const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`;
      window.open(googleCalendarUrl, '_blank');
    });
  }

  // Location Map Integration
  if (locationBtn) {
    locationBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const query = encodeURIComponent("Brgy. II Palampas, San Carlos City, Beside of NWTF Dungganon Branch");
      window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
    });
  }

  // Share / Copy Invitation Link
  const shareBtn = document.getElementById('share-btn');

  if (shareBtn) {
    shareBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const shareData = {
        title: "Gisser & Marialyn's Wedding Invitation",
        text: "You are cordially invited to celebrate the wedding of Gisser & Marialyn!",
        url: window.location.href
      };

      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        try {
          await navigator.share(shareData);
          return;
        } catch (err) {
          // Fallback to clipboard if cancelled
        }
      }

      if (navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href).then(() => {
          showToast("Invitation link copied to clipboard!");
        }).catch(() => {
          showToast("Link copied to clipboard!");
        });
      } else {
        showToast("Invitation link copied!");
      }
    });
  }

  // Interactive Specular Glare Tracking on the Invitation Card
  const invitationCard = document.getElementById('invitation-card');
  if (invitationCard) {
    invitationCard.addEventListener('mousemove', (e) => {
      if (!envelopeWrapper.classList.contains('is-open')) return;
      const rect = invitationCard.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const percentX = (x / rect.width) * 100;
      const percentY = (y / rect.height) * 100;

      invitationCard.style.setProperty('--mouse-x', `${percentX}%`);
      invitationCard.style.setProperty('--mouse-y', `${percentY}%`);
    });
  }

  // ========================================================
  // 5. AMBIENT FLOATING GOLDEN DUST PARTICLES
  // ========================================================
  const ambientCanvas = document.getElementById('ambient-canvas');
  if (ambientCanvas) {
    const ambientCtx = ambientCanvas.getContext('2d');
    let ambientParticles = [];

    function resizeAmbientCanvas() {
      ambientCanvas.width = window.innerWidth;
      ambientCanvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeAmbientCanvas);
    resizeAmbientCanvas();

    class GoldenSparkle {
      constructor() {
        this.reset(true);
      }

      reset(initial = false) {
        this.x = Math.random() * ambientCanvas.width;
        this.y = initial ? Math.random() * ambientCanvas.height : ambientCanvas.height + 10;
        this.size = Math.random() * 2.5 + 0.8;
        this.speedY = Math.random() * 0.45 + 0.25;
        this.speedX = (Math.random() - 0.5) * 0.3;
        this.opacity = Math.random() * 0.6 + 0.2;
        this.pulseSpeed = Math.random() * 0.02 + 0.01;
        this.pulse = Math.random() * Math.PI;
      }

      update() {
        this.y -= this.speedY;
        this.x += this.speedX;
        this.pulse += this.pulseSpeed;
        if (this.y < -10) {
          this.reset();
        }
      }

      draw(ctx) {
        const currentOpacity = this.opacity * (0.6 + 0.4 * Math.sin(this.pulse));
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(225, 185, 80, ${currentOpacity})`;
        ctx.shadowColor = 'rgba(255, 235, 140, 0.8)';
        ctx.shadowBlur = 8;
        ctx.fill();
      }
    }

    for (let i = 0; i < 40; i++) {
      ambientParticles.push(new GoldenSparkle());
    }

    function animateAmbient() {
      ambientCtx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
      ambientParticles.forEach((p) => {
        p.update();
        p.draw(ambientCtx);
      });
      requestAnimationFrame(animateAmbient);
    }
    animateAmbient();
  }

  // ========================================================
  // 6. METALLIC GOLD CONFETTI BURST SYSTEM
  // ========================================================
  const confettiCanvas = document.getElementById('confetti-canvas');
  let confettiPieces = [];

  function launchGoldConfetti() {
    if (!confettiCanvas) return;
    const originX = window.innerWidth / 2;
    const originY = window.innerHeight * 0.42;

    for (let i = 0; i < 85; i++) {
      confettiPieces.push(new GoldConfettiPiece(originX, originY));
    }
  }

  if (confettiCanvas) {
    const confettiCtx = confettiCanvas.getContext('2d');

    function resizeConfettiCanvas() {
      confettiCanvas.width = window.innerWidth;
      confettiCanvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeConfettiCanvas);
    resizeConfettiCanvas();

    class GoldConfettiPiece {
      constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = Math.random() * 9 + 5;
        this.width = this.size;
        this.height = this.size * (Math.random() * 0.5 + 0.6);

        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 12 + 6;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed - 5;
        this.gravity = 0.28;
        this.drag = 0.94;

        this.rotationX = Math.random() * 360;
        this.rotationY = Math.random() * 360;
        this.rotationZ = Math.random() * 360;
        this.rotSpeedX = (Math.random() - 0.5) * 12;
        this.rotSpeedY = (Math.random() - 0.5) * 14;

        const goldTones = [
          '#d4af37',
          '#fef09f',
          '#e0be53',
          '#b38728',
          '#fff6be',
          '#c5a059'
        ];
        this.color = goldTones[Math.floor(Math.random() * goldTones.length)];
        this.alpha = 1;
        this.decay = Math.random() * 0.007 + 0.005;
      }

      update() {
        this.vx *= this.drag;
        this.vy = this.vy * this.drag + this.gravity;
        this.x += this.vx;
        this.y += this.vy;

        this.rotationX += this.rotSpeedX;
        this.rotationY += this.rotSpeedY;
        this.alpha -= this.decay;
      }

      draw(ctx) {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate((this.rotationZ * Math.PI) / 180);
        ctx.scale(Math.cos((this.rotationX * Math.PI) / 180), Math.sin((this.rotationY * Math.PI) / 180));

        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.fillStyle = this.color;
        ctx.shadowColor = '#ffeaa7';
        ctx.shadowBlur = 4;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        ctx.restore();
      }
    }

    function animateConfetti() {
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      for (let i = confettiPieces.length - 1; i >= 0; i--) {
        const p = confettiPieces[i];
        p.update();
        p.draw(confettiCtx);
        if (p.alpha <= 0 || p.y > confettiCanvas.height + 50) {
          confettiPieces.splice(i, 1);
        }
      }
      requestAnimationFrame(animateConfetti);
    }
    animateConfetti();
  }
});
