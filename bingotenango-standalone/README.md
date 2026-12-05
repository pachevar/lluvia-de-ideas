# Bingotenango Standalone

Paquete independiente de **Bingotenango Digital**, extraído limpiamente del ecosistema web para poder instalarse, conectarse a su propio proyecto de Firebase, pasarela Recurrente y Bot de Telegram sin perder ninguna configuración ni funcionalidad.

## Contenido del paquete

- **Sala de Juego y Cartones**: `BingoHub`, `BingoCardView`, generador anti-colisión (`bingoGenerator.ts`) y modales de premios, instrucciones y pago en efectivo.
- **Taquilla de Boletos (Recurrente & Efectivo)**: `/juegos/bingo/boletos` (`BingoBoletos`) y `/juegos/bingo/boletos/confirmacion` (`BingoBoletosConfirmacion`).
- **Gerencia / Panel Administrador**: Ruta `/admin` (y `/gerencia`) protegida con Firebase Auth, cargando `AdminBingoTab` completo (tómbola 3D, cartones, códigos, promotores, partidas programadas, pasarela Recurrente y CRM `bingo_players`).
- **Bot de Telegram y CRM**: `src/services/bingoPlayerService.ts` + `scripts/telegram_bot_service.js` configurables mediante variables de entorno.
- **Migración de Datos**: `scripts/migrate_bingo_collections.mjs` para transferir las 10 colecciones `bingo_*` desde el Firebase anterior al nuevo.

## Instalación rápida

1. Entra a la carpeta e instala dependencias:

```bash
cd bingotenango-standalone
npm install
```

2. Copia las variables de entorno y completa las credenciales de tu proyecto Firebase y tu bot de Telegram:

```bash
cp .env.example .env
cp .firebaserc.example .firebaserc
```

Edita `.env` con tus claves (`VITE_FIREBASE_*`, `VITE_ADMIN_EMAILS`, `VITE_PUBLIC_APP_URL`, `VITE_TELEGRAM_BOT_TOKEN`, `TELEGRAM_*`) y coloca el ID real de tu proyecto en `.firebaserc`.

3. Publica las reglas de seguridad de Firestore:

```bash
firebase deploy --only firestore:rules
```

4. (Opcional) Si deseas copiar los datos existentes de Bingo desde el proyecto anterior:

Crea un archivo `.env.migrate` siguiendo las instrucciones impresas al ejecutar:

```bash
npm run migrate:bingo
```

5. Compila y despliega en Firebase Hosting:

```bash
npm run build
firebase deploy --only hosting
```

6. Ejecución local / Bot de Telegram:

```bash
npm run dev
npm run bot
```
