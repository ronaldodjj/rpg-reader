/* Lo que hace el personaje junto a la hoguera, sea quien sea: qué animación toca y en qué paso va.
   Las hojas y la lista de cuadros vienen de public/sprites/registro.json; aquí no se dibuja nada. */
export const TICK = 120; // ms por paso de la escena

const SLEEP_AFTER = 1000;                          // 2 minutos sin avanzar
const idleGap = () => 250 + Math.random() * 250;   // de 30 a 60 segundos
const BOOST = 60;                                  // lo que dura la llamarada
const clamp = v => Math.max(0, Math.min(1, v));

export function createReader(registry) {
  const pace = TICK / registry.msPorCuadro; // cuadros que avanza cada paso
  let action = '', since = 0, queued = '', asleep = 0, touched = 0, idleAt = idleGap(), lastIdle = '', stoked = -Infinity;
  let moves = registry.personajes.lector.animaciones;

  const start = (name, t) => { action = name; since = t; };
  const frameAt = (name, f) => {
    const { cuadros, bucle } = moves[name], i = Math.floor(f * pace), n = cuadros.length;
    if (i < n) return cuadros[i];
    return bucle === undefined ? cuadros[n - 1] : cuadros[bucle + (i - bucle) % (n - bucle)];
  };

  return {
    character(name) {
      moves = registry.personajes[name].animaciones;
      action = queued = lastIdle = ''; // no hereda la acción a medias del anterior
    },

    // Llamarada tras echar la rama: de 1 a 0.
    boost: t => t < stoked ? 0 : clamp(Math.min((t - stoked + 1) / 4, 1 - (t - stoked) / BOOST)),

    react(name, t) {
      touched = t;
      if (asleep) {
        asleep = 0;
        start('despertar', t);
        queued = name === 'celebrar' ? name : '';
      } else if (action === 'despertar') {
        if (name === 'celebrar') queued = name;
      } else if (name === 'celebrar') start(name, t);
      // Pasar página no corta lo que ya esté haciendo
      else if (name && !action) start(name, t);
    },

    tick(t) {
      const flare = action && moves[action].llamarada;
      // Con menos fuerza la llamarada empieza ya mediada: solo chisporrotea
      if (flare && t - since === Math.round(flare.cuadro / pace)) stoked = t - BOOST * (1 - flare.fuerza);
      if (action && (t - since) * pace >= moves[action].cuadros.length) {
        // Un respiro antes de la siguiente; pasar página no cuenta, o quien lee sin parar no vería ninguna
        if (action !== 'pagina') idleAt = Math.max(idleAt, t + 40);
        action = '';
        if (queued) { start(queued, t); queued = ''; }
      }
      if (action || asleep) return;
      if (t - touched > SLEEP_AFTER) asleep = t;
      else if (t > idleAt) {
        const options = Object.keys(moves).filter(a => moves[a].azar && a !== lastIdle);
        lastIdle = options[Math.floor(Math.random() * options.length)];
        start(lastIdle, t);
        idleAt = t + idleGap();
      }
    },

    // Cuadro de la hoja que toca ver en el paso t
    frame(t) {
      if (action) return frameAt(action, t - since);
      return asleep ? frameAt('dormir', t - asleep) : frameAt('leer', t);
    },
  };
}
