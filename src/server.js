require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
  =======================================================
  🚀 FIA (Financial Intelligence Agent) Backend API Server
  =======================================================
  📡 Listening on port : http://localhost:${PORT}
  🛠️ Environment       : ${process.env.NODE_ENV || 'development'}
  🤖 Groq AI Integration: Strict Single External Provider
  =======================================================
  `);
});
