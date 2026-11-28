    const revealItems = document.querySelectorAll('[data-reveal]');
    const portfolio = document.getElementById('portfolio');
    const modal = document.getElementById('project-modal');
    const modalImage = document.getElementById('modal-image');
    const modalType = document.getElementById('modal-type');
    const modalTitle = document.getElementById('modal-title');
    const modalDescription = document.getElementById('modal-description');
    const modalMedia = document.getElementById('modal-media');
    const previousImageButton = modal.querySelector('.carousel-prev');
    const nextImageButton = modal.querySelector('.carousel-next');
    const galleryCount = document.getElementById('gallery-count');
    const galleryDots = document.getElementById('gallery-dots');
    const closeButton = modal.querySelector('.modal-close');
    let lastFocus = null;
    let galleryImages = [];
    let galleryAlts = [];
    let galleryIndex = 0;
    let pointerStartX = null;

    document.getElementById('year').textContent = new Date().getFullYear();

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); } });
    }, { threshold: .15 });
    revealItems.forEach(el => observer.observe(el));

    function renderGalleryImage(index) {
      if (!galleryImages.length) return;
      galleryIndex = (index + galleryImages.length) % galleryImages.length;
      modalImage.classList.add('is-changing');
      modalImage.src = galleryImages[galleryIndex];
      modalImage.alt = galleryAlts[galleryIndex] || modalTitle.textContent;
      galleryCount.textContent = `${String(galleryIndex + 1).padStart(2, '0')} / ${String(galleryImages.length).padStart(2, '0')}`;
      galleryDots.querySelectorAll('.gallery-dot').forEach((dot, dotIndex) => {
        dot.setAttribute('aria-current', dotIndex === galleryIndex ? 'true' : 'false');
      });
      requestAnimationFrame(() => requestAnimationFrame(() => modalImage.classList.remove('is-changing')));
    }

    function prepareGallery(project) {
      galleryImages = (project.dataset.images || project.dataset.image).split('|').filter(Boolean);
      galleryAlts = (project.dataset.alts || project.querySelector('img').alt).split('|');
      galleryIndex = 0;
      galleryDots.replaceChildren();
      galleryImages.forEach((_, index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'gallery-dot';
        dot.setAttribute('aria-label', `Ver imagem ${index + 1} de ${galleryImages.length}`);
        dot.addEventListener('click', () => renderGalleryImage(index));
        galleryDots.appendChild(dot);
      });
      modal.classList.toggle('has-gallery', galleryImages.length > 1);
      renderGalleryImage(0);
    }

    function openProject(project) {
      lastFocus = document.activeElement;
      modalType.textContent = project.dataset.type;
      modalTitle.textContent = project.dataset.title;
      modalDescription.textContent = project.dataset.description;
      prepareGallery(project);
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
      closeButton.focus();
    }
    function closeProject() {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      if (lastFocus) lastFocus.focus();
    }
    portfolio.addEventListener('click', event => {
      const project = event.target.closest('.project');
      if (project) openProject(project);
    });
    portfolio.addEventListener('keydown', event => {
      const project = event.target.closest('.project');
      if (project && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); openProject(project); }
    });
    closeButton.addEventListener('click', closeProject);
    previousImageButton.addEventListener('click', () => renderGalleryImage(galleryIndex - 1));
    nextImageButton.addEventListener('click', () => renderGalleryImage(galleryIndex + 1));
    modalMedia.addEventListener('pointerdown', event => { pointerStartX = event.clientX; });
    modalMedia.addEventListener('pointerup', event => {
      if (pointerStartX === null || galleryImages.length < 2) return;
      const distance = event.clientX - pointerStartX;
      pointerStartX = null;
      if (Math.abs(distance) < 45) return;
      renderGalleryImage(galleryIndex + (distance < 0 ? 1 : -1));
    });
    modalMedia.addEventListener('pointercancel', () => { pointerStartX = null; });
    modal.addEventListener('click', e => { if (e.target === modal) closeProject(); });
    document.addEventListener('keydown', e => {
      if (!modal.classList.contains('open')) return;
      if (e.key === 'Escape') closeProject();
      if (e.key === 'ArrowLeft' && galleryImages.length > 1) renderGalleryImage(galleryIndex - 1);
      if (e.key === 'ArrowRight' && galleryImages.length > 1) renderGalleryImage(galleryIndex + 1);
    });

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const heroVideo = document.querySelector('.hero-video');
    let heroVideoRequested = false;
    function requestHeroVideo() {
      if (!heroVideo || heroVideoRequested || motionPreference.matches || document.hidden) return;
      heroVideoRequested = true;
      const startVideo = () => {
        heroVideo.src = heroVideo.dataset.src;
        heroVideo.load();
        heroVideo.play().catch(() => {});
      };
      if ('requestIdleCallback' in window) requestIdleCallback(startVideo, { timeout: 3000 });
      else setTimeout(startVideo, 1200);
    }
    if (heroVideo) {
      const syncHeroMotion = () => {
        if (motionPreference.matches) heroVideo.pause();
        else if (heroVideoRequested && !document.hidden) heroVideo.play().catch(() => {});
      };
      motionPreference.addEventListener('change', syncHeroMotion);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) heroVideo.pause();
        else syncHeroMotion();
      });
      if (document.readyState === 'complete') requestHeroVideo();
      else window.addEventListener('load', requestHeroVideo, { once: true });
    }

    // Versão nativa do preset "slide" do TextEffect: revela cada palavra
    // individualmente, sem exigir React e preservando toda a marcação semântica.
    const textEffectTargets = document.querySelectorAll([
      'h1',
      'main h2',
      'main h3',
      '.section-label',
      '.intro-copy p',
      '.portfolio-head > p',
      '.service p',
      '.process-top > p',
      '.process-step p',
      '.project-type',
      '.project-source',
      '.contact-meta > div'
    ].join(','));

    function enhanceTextEffect(element) {
      let wordIndex = 0;
      function wrapTextNodes(node) {
        Array.from(node.childNodes).forEach(child => {
          if (child.nodeType === Node.TEXT_NODE && /\S/.test(child.textContent)) {
            const fragment = document.createDocumentFragment();
            child.textContent.split(/(\s+)/).forEach(token => {
              if (!token) return;
              if (/^\s+$/.test(token)) {
                fragment.appendChild(document.createTextNode(token));
                return;
              }
              const clip = document.createElement('span');
              const word = document.createElement('span');
              clip.className = 'text-effect-word';
              clip.style.setProperty('--word-index', wordIndex++);
              word.textContent = token;
              clip.appendChild(word);
              fragment.appendChild(clip);
            });
            child.replaceWith(fragment);
          } else if (child.nodeType === Node.ELEMENT_NODE && !child.matches('br, script, style')) {
            wrapTextNodes(child);
          }
        });
      }
      wrapTextNodes(element);
      if (wordIndex) element.classList.add('text-effect-enhanced');
    }

    textEffectTargets.forEach(enhanceTextEffect);
    if (motionPreference.matches) {
      textEffectTargets.forEach(element => element.classList.add('text-effect-visible'));
    } else {
      const textEffectObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('text-effect-visible');
          textEffectObserver.unobserve(entry.target);
        });
      }, { threshold: .12, rootMargin: '0px 0px -5% 0px' });
      textEffectTargets.forEach(element => textEffectObserver.observe(element));
    }

    if (window.gsap && window.ScrollTrigger && !motionPreference.matches) {
      gsap.registerPlugin(ScrollTrigger);
      gsap.utils.toArray('.project img:not([data-cinematic-image])').forEach(image => {
        gsap.fromTo(image,
          { scale: 1.08 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: image.closest('.project'),
              start: 'top bottom',
              end: 'bottom top',
              scrub: .8
            }
          }
        );
      });
      gsap.utils.toArray('.section-label').forEach(label => {
        gsap.from(label, {
          x: -22,
          opacity: 0,
          duration: .75,
          ease: 'power2.out',
          scrollTrigger: { trigger: label, start: 'top 88%', once: true }
        });
      });
    }
    const vertexShaderSource = `
      attribute vec2 a_position;
      varying vec2 v_uv;
      void main() {
        v_uv = a_position * 0.5 + 0.5;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;
    const fragmentShaderSource = `
      precision highp float;
      uniform sampler2D u_image;
      uniform float u_time;
      uniform float u_scene;
      uniform vec2 u_view;
      uniform vec2 u_image_size;
      varying vec2 v_uv;

      float softBox(vec2 p, vec2 low, vec2 high, float edge) {
        vec2 a = smoothstep(low, low + vec2(edge), p);
        vec2 b = 1.0 - smoothstep(high - vec2(edge), high, p);
        return a.x * a.y * b.x * b.y;
      }
      float insideEdge(vec2 p, vec2 a, vec2 b, float feather) {
        vec2 edge = b - a;
        float distance = (edge.x * (p.y - a.y) - edge.y * (p.x - a.x)) / length(edge);
        return smoothstep(0.0, feather, distance);
      }

      void main() {
        float viewAspect = u_view.x / u_view.y;
        float imageAspect = u_image_size.x / u_image_size.y;
        vec2 cover = vec2(1.0);
        if (viewAspect > imageAspect) cover.y = imageAspect / viewAspect;
        else cover.x = viewAspect / imageAspect;

        // Enquadramento fixo: a arquitetura nunca muda de posição ou escala.
        vec2 sampleWindow = cover;
        vec2 uv = (v_uv - 0.5) * sampleWindow + 0.5;
        vec2 point = vec2(uv.x, 1.0 - uv.y);
        vec3 original = texture2D(u_image, uv).rgb;
        float isHero = step(0.5, u_scene);

        // Máscara recuada para dentro da piscina: borda, piso e encontro com o jardim ficam rígidos.
        float waterTop = 0.68 + point.x * 0.07;
        float water = isHero *
          smoothstep(waterTop + 0.050, waterTop + 0.105, point.y) *
          insideEdge(point, vec2(0.975, 0.715), vec2(0.975, 0.99), 0.035) *
          insideEdge(point, vec2(0.975, 0.99), vec2(0.025, 0.99), 0.035) *
          insideEdge(point, vec2(0.025, 0.99), vec2(0.025, 0.715), 0.035);

        // Vegetação: regiões laterais e canteiros, filtradas pela cor verde.
        float heroVegetation = clamp(
          softBox(point, vec2(0.00, 0.02), vec2(0.30, 0.66), 0.08) +
          softBox(point, vec2(0.73, 0.00), vec2(1.00, 0.66), 0.07) +
          softBox(point, vec2(0.00, 0.52), vec2(1.00, 0.76), 0.07), 0.0, 1.0);
        float projectVegetation = clamp(
          softBox(point, vec2(0.00, 0.36), vec2(0.33, 0.87), 0.08) +
          softBox(point, vec2(0.45, 0.20), vec2(0.72, 0.82), 0.07) +
          softBox(point, vec2(0.00, 0.62), vec2(1.00, 0.91), 0.07) +
          softBox(point, vec2(0.91, 0.20), vec2(1.00, 0.72), 0.04), 0.0, 1.0);
        float vegetationRegion = mix(projectVegetation, heroVegetation, isHero);
        float green = smoothstep(-0.04, 0.12, original.g - original.b) *
          (1.0 - smoothstep(0.10, 0.31, original.r - original.g));
        // A construção é uma zona protegida: portas, cobertura, paredes e interiores ficam rígidos.
        float heroStructure = softBox(point, vec2(0.22, 0.24), vec2(1.00, 0.655), 0.012);
        float projectStructure = softBox(point, vec2(0.07, 0.15), vec2(0.99, 0.72), 0.014);
        float structure = mix(projectStructure, heroStructure, isHero);
        float poolEdgeProtection = mix(1.0, smoothstep(0.040, 0.095, abs(point.y - waterTop)), isHero);
        float foliage = vegetationRegion * green * (1.0 - water) * (1.0 - structure) * poolEdgeProtection;

        // Céu com limite inclinado para não tocar na cobertura.
        float skyLimit = mix(0.47, 0.23, smoothstep(0.30, 0.78, point.x));
        float clouds = isHero * (1.0 - smoothstep(skyLimit - 0.07, skyLimit, point.y));

        float breeze = sin(u_time * 0.78 + point.y * 18.0) +
          sin(u_time * 1.17 + point.x * 15.0) * 0.48;
        vec2 motion = vec2(0.0);
        // A água não desloca a textura: o movimento vem apenas de luz e reflexos,
        // garantindo que nenhuma parte da borda seja deformada.
        motion.x += foliage * breeze * 0.0037;
        motion.y += foliage * sin(u_time * 0.63 + point.x * 13.0) * 0.00135;
        // Movimento de nuvens deliberadamente leve e lento.
        motion.x += clouds * (sin(u_time * 0.16 + point.y * 5.0) * 0.0016 + sin(u_time * 0.08) * 0.0007);
        motion.y += clouds * sin(u_time * 0.11 + point.x * 3.0) * 0.00035;

        vec3 color = texture2D(u_image, clamp(uv + motion, 0.002, 0.998)).rgb;
        float rippleA = sin(point.x * 118.0 + u_time * 2.25 + sin(point.y * 38.0));
        float rippleB = sin(point.x * 63.0 - u_time * 1.45 + point.y * 81.0);
        float rippleC = sin(point.y * 142.0 + u_time * 1.05);
        float shimmer = (rippleA * 0.48 + rippleB * 0.31 + rippleC * 0.21) * water;
        float travellingLight = pow(max(0.0, sin(point.x * 34.0 - u_time * 1.35 + point.y * 8.0)), 8.0) * water;
        color += vec3(0.038, 0.053, 0.068) * shimmer;
        color += vec3(0.10, 0.075, 0.045) * travellingLight;
        gl_FragColor = vec4(color, 1.0);
      }
    `;

    function compileShader(gl, type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn(gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    function startLivingScene(canvas) {
      if (motionPreference.matches) return;
      const frame = canvas.closest('[data-living-scene-container]');
      const image = frame.querySelector('[data-cinematic-image]');
      const isHero = canvas.dataset.scene !== 'project';
      const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
      if (!gl) return;
      const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
      const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
      if (!vertex || !fragment) return;
      const program = gl.createProgram();
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      gl.useProgram(program);

      const vertices = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'a_position');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

      const timeLocation = gl.getUniformLocation(program, 'u_time');
      const viewLocation = gl.getUniformLocation(program, 'u_view');
      gl.uniform1i(gl.getUniformLocation(program, 'u_image'), 0);
      gl.uniform1f(gl.getUniformLocation(program, 'u_scene'), isHero ? 1 : 0);
      gl.uniform2f(gl.getUniformLocation(program, 'u_image_size'), image.naturalWidth, image.naturalHeight);
      let needsResize = true;
      let visible = true;
      let running = false;
      const startedAt = performance.now();

      function resize() {
        const rect = canvas.getBoundingClientRect();
        const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
        const scale = Math.min(ratio, 1800 / Math.max(rect.width, 1));
        const width = Math.max(1, Math.round(rect.width * scale));
        const height = Math.max(1, Math.round(rect.height * scale));
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
          gl.viewport(0, 0, width, height);
        }
        gl.uniform2f(viewLocation, width, height);
        needsResize = false;
      }
      function render(now) {
        if (!visible || document.hidden || motionPreference.matches) { running = false; return; }
        if (needsResize) resize();
        const elapsed = now - startedAt;
        gl.uniform1f(timeLocation, elapsed / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        canvas.classList.add('ready');
        canvas.dataset.animated = 'true';
        canvas.dataset.motionFrame = String(Math.round(elapsed));
        requestAnimationFrame(render);
      }
      function requestRender() {
        if (!running && visible && !document.hidden && !motionPreference.matches) {
          running = true;
          requestAnimationFrame(render);
        }
      }
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; requestRender(); }, { rootMargin: '120px' }).observe(frame);
      new ResizeObserver(() => { needsResize = true; requestRender(); }).observe(frame);
      document.addEventListener('visibilitychange', requestRender);
      motionPreference.addEventListener('change', requestRender);
      requestRender();
    }

    document.querySelectorAll('[data-living-scene]').forEach(canvas => {
      const image = canvas.closest('[data-living-scene-container]').querySelector('[data-cinematic-image]');
      if (image.complete && image.naturalWidth) startLivingScene(canvas);
      else image.addEventListener('load', () => startLivingScene(canvas), { once: true });
    });
