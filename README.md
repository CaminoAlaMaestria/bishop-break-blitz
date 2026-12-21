# Diagonal Dish Dash

Quiero un juego arcade en el navegador para practicar el movimiento del alfil de ajedrez, que se mueve solo en diagonal y por tanto nunca sale de las casillas de su color (un alfil de casillas blancas y otro de negras nunca se encuentran). La temática es romper platos que van apareciendo o rodando por el tablero, con un tiempo límite, y alfiles enemigos que si nos tocan nos hacen perder vida. Es algo parecido al comecocos (Pac-Man) pero en las diagonales de un tablero de ajedrez, con muros, agujeros y obstáculos que no dejan pasar.

Controles y jugabilidad (opción elegida): movimiento continuo en tiempo real. El alfil patina rápido por las diagonales mientras se mantiene pulsada una dirección diagonal (flechas direccionales diagonales: ↖ ↗ ↙ ↘, o WASD con Q/E/Z/C, o deslizar el dedo en móvil). Cambios de rumbo rápidos e instantáneos al pulsar otra dirección diagonal. La velocidad aumenta con el tiempo o por nivel para incrementar la tensión.

Detalles de diseño acordados:
- Niveles jugados sobre un solo color de casilla: toda la acción ocurre en la red diagonal del color del alfil del jugador; las casillas del otro color son fondo inerte.
- Muros, mesas, columnas y agujeros cortan las diagonales y obligan a planificar rutas; chocar con un muro frena el alfil, caer en un agujero penaliza o quita vida.
- Platos que aparecen en casillas (con temporizador o rodando): pasar por encima los rompe con efecto y sonido satisfactorio de vajilla rota.
- Combos: romper varios platos seguidos en la misma diagonal sin frenar da multiplicador de puntuación.
- Platos dorados especiales: dan unos segundos de modo invencible para poder embestir y eliminar a los alfiles enemigos (como la píldora de poder de Pac-Man).
- Alfiles enemigos del mismo color que el jugador patrullan rebotando en obstáculos o siguiendo rutas por las diagonales; tocarlos quita vida. Verlos venir por la misma diagonal obliga a virar 90 grados.
- Tiempo límite por pantalla u objetivo de platos rotos para pasar de nivel; puntuación, vidas y nivel visible en pantalla.
- Estética divertida y ligera, tipo cocina/vajilla, con animaciones fluidas, partículas al romper platos y sonidos.
- Juego liviano, con pantalla de inicio, pausa y game over, y adaptado también para jugar en móvil con gestos táctiles diagonales.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://bishop-break-blitz.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0d49d9f4-5c64-4bee-ac56-ad351a8cf205).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
