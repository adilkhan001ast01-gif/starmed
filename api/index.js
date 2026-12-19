import backend from '../backend/dist/server.js';

// The backend package is compiled to CommonJS. Vercel owns the HTTP listener.
export default backend.default;
