import express from 'express';
import { createServer as createViteServer } from 'vite';
import axios from 'axios';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(cookieParser());

const CLIENT_ID = process.env.LINKEDIN_CLIENT_ID;
const CLIENT_SECRET = process.env.LINKEDIN_CLIENT_SECRET;

console.log('DEBUG: Client ID:', CLIENT_ID);
console.log('DEBUG: Client Secret:', CLIENT_SECRET ? '***' : 'undefined');

const rawAppUrl = 'http://localhost:3000/auth/linkedin/callback';
const APP_URL = rawAppUrl.endsWith('/') ? rawAppUrl.slice(0, -1) : rawAppUrl;
const REDIRECT_URI = `${APP_URL}/auth/linkedin/callback`;

console.log('LinkedIn OAuth Configured with Redirect URI:', REDIRECT_URI);

app.get('/api/auth/linkedin/url', (req, res) => {
  const scope = 'openid profile email';
  const state = Math.random().toString(36).substring(7);
  const authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&state=${state}&scope=${encodeURIComponent(scope)}`;
  
  console.log('DEBUG: Full Auth URL:', authUrl);
  console.log('DEBUG: Client ID in URL:', CLIENT_ID);
  console.log('DEBUG: Redirect URI in URL:', REDIRECT_URI);
  
  res.json({ url: authUrl, redirectUri: REDIRECT_URI });
});

app.get('/auth/linkedin/callback', async (req, res) => {
  const { code, error } = req.query;

  if (error) {
    return res.send(`
      <script>
        window.opener.postMessage({ type: 'OAUTH_ERROR', error: '${error}' }, '*');
        window.close();
      </script>
    `);
  }

  try {
    const tokenResponse = await axios.post('https://www.linkedin.com/oauth/v2/accessToken', null, {
      params: {
        grant_type: 'authorization_code',
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
      },
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    const accessToken = tokenResponse.data.access_token;

    res.send(`
      <html>
        <body>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'OAUTH_SUCCESS', accessToken: '${accessToken}' }, '*');
              window.close();
            } else {
              window.location.href = '/';
            }
          </script>
          <p>Authentication successful. Closing window...</p>
        </body>
      </html>
    `);
  } catch (err: any) {
    console.error('LinkedIn Token Exchange Error:', err.response?.data || err.message);
    res.status(500).send('Authentication failed');
  }
});

app.get('/api/linkedin/userinfo', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'No token provided' });

  try {
    const response = await axios.get('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: authHeader },
    });
    res.json(response.data);
  } catch (err: any) {
    console.error('LinkedIn UserInfo Error:', err.response?.data || err.message);
    res.status(err.response?.status || 500).json(err.response?.data || { error: 'Failed to fetch user info' });
  }
});

app.post('/api/user/save', (req, res) => {
  const userData = req.body;
  console.log('Saving user data to backend:', userData);
  res.json({ status: 'success', message: 'User data saved successfully', data: userData });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
