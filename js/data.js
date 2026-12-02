/* =============================================================================
   MILENIO TECH 2026 — contenido de las 5 columnas
   Para clonar esta plantilla a Política 2026: copia el proyecto, cambia
   SPECIAL.meta y SPECIAL.columns (títulos, paletas, imágenes y datos).
   La app (js/app.js + css/app.css) no necesita tocarse.
   ============================================================================= */
window.MILENIO_SPECIAL = {
  /* ---------- RITMO Y MOVIMIENTO (todo configurable aquí) ---------- */
  config: {
    slideMs: 7800,          // cuánto dura cada foto/diapositiva (ms). 7–8 s = pausado, legible en TV
    fadeMs: 1200,           // duración del crossfade entre fotos (ms)
    openMs: 900,            // apertura/cierre de columnas (ms)
    firstSlideDelayMs: 700, // la 1ª foto espera a que termine de abrir la columna
    idleKenBurnsMs: 26000,  // vaivén lento de las portadas en la vista de 5 columnas
    kenBurns: { min: 1.06, max: 1.16 },  // zoom suave (sólo transform: translate3d + scale)
    autoplay: true
  },

  meta: {
    kicker: "MILENIO TECH",
    title: "LO MEJOR DE MILENIO TECH 2026",
    year: "2026",
    edition: "Especial de cierre"
  },

  columns: [
    {
      id: "ia",
      num: "01",
      title: "IA Y AGENTES",
      tabTitle: "IA",
      subtitle: "De platicar a ejecutar",
      theme: {
        accent: "#3EE6B0",
        accent2: "#7CFFEF",
        mid: "#0B3D32",
        wash: "rgba(6, 40, 32, 0.42)"
      },
      cover: "assets/jensen-gtc-2026.webp",
      coverPosition: "50% 12%",
      slides: [
        {
          src: "assets/jensen-gtc-2026.webp",
          position: "center 18%",
          kicker: "NVIDIA  ·  GTC 2026",
          title: "Jensen Huang",
          fact: "El arquitecto de esta era, con el chip en la mano."
        },
        {
          src: "assets/gemini-spark-hero.webp",
          position: "center center",
          kicker: "GOOGLE  ·  MAYO 2026",
          title: "Gemini Spark",
          fact: "Agente 24/7 · más de 900 millones de usuarios."
        },
        {
          src: "assets/chatgpt-work.webp",
          position: "center 40%",
          kicker: "OPENAI  ·  JULIO 2026",
          title: "ChatGPT Work",
          fact: "Entra a tus apps y entrega el trabajo terminado."
        },
        {
          src: "assets/siri-ai-hero-18.webp",
          position: "center 40%",
          kicker: "APPLE  ·  SEPTIEMBRE 2026",
          title: "Siri AI",
          fact: "Entiende la pantalla. En español, desde octubre."
        }
      ]
    },

    {
      id: "plegables",
      num: "02",
      title: "PLEGABLES",
      tabTitle: "PLEGABLES",
      subtitle: "El año en que se doblaron todos",
      theme: {
        accent: "#4DA3FF",
        accent2: "#9B6BFF",
        mid: "#0B1C3A",
        wash: "rgba(8, 16, 42, 0.40)"
      },
      cover: "assets/iphone-duo-opening.webp",
      coverPosition: "center 35%",
      slides: [
        {
          src: "assets/iphone-duo-opening.webp",
          position: "center 30%",
          kicker: "APPLE  ·  DESDE OCTUBRE",
          title: "iPhone Duo",
          fact: "El primer iPhone plegable · desde 47,999 pesos."
        },
        {
          fx: "unfold", fadeMs: 800,                       /* escena especial: el iPhone Duo se abre en pantalla */
          srcL: "assets/iphone-duo-open-l.webp",
          srcR: "assets/iphone-duo-open-r.webp",
          kicker: "APPLE  ·  7.6 PULGADAS",
          title: "La pantalla más grande en un iPhone",
          fact: "Se abre como un libro. Formato pasaporte, cerrado."
        },
        {
          src: "assets/samsung-z8-lineup.webp",
          position: "center 50%",
          kicker: "SAMSUNG  ·  AGOSTO 2026",
          title: "Galaxy Z Fold 8, Ultra y Flip 8",
          fact: "El Fold más ligero de Samsung: 201 gramos."
        },
        {
          src: "assets/razr-fold-hero-blue.webp",
          position: "center 45%",
          kicker: "MOTOROLA  ·  MAYO 2026",
          title: "Razr Fold y Razr Ultra",
          fact: "Motorola entra al formato grande y gana el flip del año."
        }
      ]
    },

    {
      id: "gadgets",
      num: "03",
      title: "GADGETS Y RAM",
      tabTitle: "GADGETS",
      subtitle: "Lo que cupo en la bolsa — y lo que encareció todo",
      theme: {
        accent: "#E8A04A",
        accent2: "#F3D19A",
        mid: "#2A1A0A",
        wash: "rgba(28, 16, 6, 0.38)"
      },
      cover: "assets/iphone-18-pro-burgundy.webp",
      coverPosition: "72% 40%",
      slides: [
        {
          src: "assets/iphone-18-pro-burgundy.webp",
          position: "72% 40%",
          kicker: "APPLE  ·  IPHONE DEL AÑO",
          title: "iPhone 18 Pro",
          fact: "Cámara de 48 MP con apertura variable de verdad."
        },
        {
          src: "assets/macbook-neo-design.webp",
          position: "center 42%",
          kicker: "APPLE  ·  LA LAPTOP DEL AÑO",
          title: "MacBook Neo",
          fact: "Nació en 599 dólares. En junio, por la RAM, subió a 699."
        },
        {
          src: "assets/rayban-meta-header.webp",
          position: "center 30%",
          kicker: "META  ·  YA EN MÉXICO",
          title: "Ray-Ban Meta Gen 3",
          fact: "Desde 449 dólares. Los Audio, desde 349, se ven normales."
        },
        {
          src: "assets/jensen-vera-rubin-stage.webp",
          position: "center 55%",
          kicker: "LA CRISIS DE LA MEMORIA",
          title: "RAMageddon",
          fact: "La IA se comió la RAM. En 2027 la oferta seguirá apretada."
        }
      ]
    },

    {
      id: "sueno",
      num: "04",
      title: "SALUD Y SUEÑO",
      tabTitle: "SUEÑO",
      subtitle: "Medirse sin una pantalla en la cara",
      theme: {
        accent: "#D48CFF",
        accent2: "#F3B4D8",
        mid: "#2A1030",
        wash: "rgba(28, 8, 32, 0.42)"
      },
      cover: "assets/oura-ring-5-lifestyle.webp",
      coverPosition: "56% 45%",
      slides: [
        {
          src: "assets/eightsleep-pod6-intro.webp",
          position: "center 55%",
          kicker: "EIGHT SLEEP  ·  SEPTIEMBRE 2026",
          title: "Pod 6",
          fact: "Desde 1,999 dólares. 18 sensores, nada puesto en el cuerpo."
        },
        {
          src: "assets/oura-ring-5-lifestyle.webp",
          position: "56% 45%",
          kicker: "OURA  ·  JUNIO 2026",
          title: "Oura Ring 5",
          fact: "40% más chico. Desde 399 dólares. Hasta 9 días de batería."
        },
        {
          src: "assets/fitbit-air-2.webp",
          position: "center 45%",
          kicker: "GOOGLE  ·  FITBIT AIR",
          title: "Fitbit Air",
          fact: "Pulsera sin pantalla. Desde 99 dólares, el sueño en el teléfono."
        }
      ]
    },

    {
      id: "gaming",
      num: "05",
      title: "GAMING Y PANTALLAS",
      tabTitle: "GAMING",
      subtitle: "Dos caminos para hacer historia",
      theme: {
        accent: "#FF5A3C",
        accent2: "#FFB070",
        mid: "#2A0A0A",
        wash: "rgba(32, 6, 8, 0.38)"
      },
      cover: "assets/gta-vi-poster.webp",
      coverPosition: "center 40%",
      slides: [
        {
          src: "assets/gta-vi-poster.webp",
          position: "center 42%",
          kicker: "ROCKSTAR  ·  19 DE NOVIEMBRE",
          title: "Grand Theft Auto VI",
          fact: "3,790 MDD en su primer día. El mayor estreno de la historia."
        },
        {
          src: "assets/gta-vi-jason-lucia.webp",
          position: "40% 35%",
          kicker: "PLAYSTATION 5",
          title: "39 millones en un fin de semana",
          fact: "En YouTube, el día uno superó 3,500 millones de vistas."
        },
        {
          src: "assets/zelda-oot-hero.webp",
          position: "center 45%",
          kicker: "NINTENDO SWITCH 2  ·  5 DE NOVIEMBRE",
          title: "Ocarina of Time",
          fact: "5.2 millones en 4 días. Un clásico de 1998, rehecho bien."
        },
        {
          src: "assets/youtube-mexico.webp",
          position: "center 45%",
          kicker: "YOUTUBE MÉXICO  ·  2026",
          title: "Lo que vimos en casa",
          fact: "Mundial, Fer Jalil, Penitencia y La Cotorrisa."
        }
      ]
    }
  ]
};
