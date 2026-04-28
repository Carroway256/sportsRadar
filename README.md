# Football Simulation Backend

NestJS + WebSocket backend in TypeScript for simulating these matches:

- Germany vs Poland
- Brazil vs Mexico
- Argentina vs Uruguay

## Features

- Start, finish, and restart simulation lifecycle
- Name validation on start:
  - 8 to 30 characters
  - letters, digits, and whitespaces only
- Start cooldown: simulation cannot be started more frequently than once per 5 seconds
- Match timeline:
  - duration up to 9 seconds
  - exactly one random team scores every second
  - first goal at second 1, last goal at second 9
- Manual finish before 9 seconds, otherwise automatic finish at second 9
- In-memory state (no database)
- Unit and e2e tests

## Tech Stack

- Node.js
- TypeScript
- NestJS
- Socket.IO (WebSockets)
- Jest + Supertest

## Run Locally

```bash
npm install
npm run start:dev
```

Server starts on `http://localhost:3000`.

## Build

```bash
npm run build
npm run start
```

## Test

```bash
npm test
npm run test:e2e
```

## HTTP API

### Start simulation

`POST /simulation/start`

Request body:

```json
{
  "name": "Katar 2023"
}
```

### Manually finish simulation

`POST /simulation/finish`

### Restart finished simulation

`POST /simulation/restart`

### Current state helper endpoint

`GET /simulation/state`

## WebSocket Events

Connect using Socket.IO to `ws://localhost:3000`.

- `simulation.started` -> full simulation state
- `simulation.goal` -> goal tick payload `{ tick, team, scoreboard }`
- `simulation.finished` -> `{ reason: "manual" | "automatic", state }`
- `simulation.restarted` -> full simulation state after restart

## Notes

- Restart is allowed only when the simulation is in `finished` state and resets scores.
- This solution uses modular structure (`simulation` domain + gateway) to keep logic scalable as the app grows.
