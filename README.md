# Passir — prototipo de campo

Aplicación web para jornadas rurales con conectividad limitada.

## Requisitos

- Node.js
- PostgreSQL local con base `passir`

## Arranque

```bash
npm install
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Cuentas de prueba

La base inicia en cero: sin instituciones, población ni encuestas.
Solo quedan los 3 perfiles. Contraseña para todas: `Passir2026`

- `admin@passir.local`
- `digitador@passir.local`
- `psicologo@passir.local`

## Flujo

1. El administrador crea instituciones o puntos territoriales, importa Excel y asigna usuarios.
2. El digitador descarga la jornada, elige categoría, encuesta y envía.
3. El psicólogo revisa clasificaciones y programa actividades.
