const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const app = express();
const PORT = 3000;

/**
 * SESSION CONFIGURATION
 * In a real-world scenario, this tracks the user's progress 
 * from the login page to the verification page.
 */
app.use(session({
    secret: 'fb-security-demo-key',
    resave: false,
    saveUninitialized: true,
    cookie: { httpOnly: true, maxAge: 1000 * 60 * 10 } // 10-minute session
}));

app.use(bodyParser.urlencoded({ extended: true }));

/**
 * FACEBOOK INTERNAL CSS 
 * Pure CSS layout to ensure the design works without an internet connection.
 */
const fbLayout = (content) => `
    <html>
    <head>
        <title>Facebook - Log In or Sign Up</title>
        <style>
            body { background-color: #f0f2f5; font-family: Helvetica, Arial, sans-serif; margin: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; }
            .logo { color: #1877f2; font-size: 60px; font-weight: 800; margin-bottom: 20px; letter-spacing: -2px; }
            .card { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0, 0, 0, .1), 0 8px 16px rgba(0, 0, 0, .1); width: 396px; text-align: center; box-sizing: border-box; }
            input { width: 100%; padding: 14px; margin-bottom: 12px; border: 1px solid #dddfe2; border-radius: 6px; font-size: 17px; box-sizing: border-box; outline: none; }
            input:focus { border-color: #1877f2; box-shadow: 0 0 0 2px #e7f3ff; }
            .btn-blue { background-color: #1877f2; color: white; border: none; border-radius: 6px; font-size: 20px; font-weight: bold; padding: 12px; width: 100%; cursor: pointer; margin-top: 10px; transition: background 0.2s; }
            .btn-blue:hover { background-color: #166fe5; }
            .btn-green { background-color: #42b72a; color: white; border: none; border-radius: 6px; font-size: 17px; font-weight: bold; padding: 12px; width: 70%; cursor: pointer; margin-top: 20px; }
            .footer { margin-top: 80px; font-size: 12px; color: #737373; width: 100%; max-width: 1000px; border-top: 1px solid #dddfe2; padding-top: 20px; text-align: left; padding-left: 20px; box-sizing: border-box; }
            .otp-input { letter-spacing: 15px; font-size: 30px; font-weight: bold; text-align: center; }
            hr { border: 0; border-top: 1px solid #dadde1; margin: 20px 0; }
            a { color: #1877f2; text-decoration: none; font-size: 14px; }
            a:hover { text-decoration: underline; }
            p { color: #1c1e21; font-size: 15px; line-height: 1.4; margin-bottom: 20px; text-align: center; }
            h3 { font-size: 18px; font-weight: bold; color: #1c1e21; margin-top: 0; margin-bottom: 10px; }
            .cancel-btn { background:#e4e6eb; color:#4b4f56; padding:12px; border-radius:6px; font-weight:bold; width:100%; text-align:center; box-sizing:border-box; font-size:14px; display: flex; align-items: center; justify-content: center; text-decoration: none; }
        </style>
    </head>
    <body>
        <div class="logo">facebook</div>
        <div class="card">${content}</div>
        <div class="footer">English (US) • Español • Português (Brasil) • Français (France) • Deutsch</div>
    </body>
    </html>
`;

// --- ROUTES ---

// 1. Initial Login Page
app.get('/', (req, res) => {
    res.send(fbLayout(`
        <h2 style="font-weight: normal; font-size: 18px; margin-bottom: 20px; color: #1c1e21;">Log Into Facebook</h2>
        <form action="/login" method="POST">
            <input type="text" name="user" placeholder="Email or phone number" required>
            <input type="password" name="pass" placeholder="Password" required>
            <button type="submit" class="btn-blue">Log In</button>
            <div style="margin-top: 15px;"><a href="#">Forgot account?</a></div>
            <hr>
            <button type="button" class="btn-green">Create new account</button>
        </form>
    `));
});

// 2. Step 1 Logic: Accept anything and generate random code
app.post('/login', (req, res) => {
    const userId = req.body.user;
    const randomCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Store identity and code in the session
    req.session.userId = userId;
    req.session.mfaPending = true;
    req.session.currentOTP = randomCode;

    // Simulation: Print code to the server console/terminal
    console.log(`\n🔵 [AUTH SIMULATION]`);
    console.log(`Account Detected: ${userId}`);
    console.log(`Sending 6-digit Code: ${randomCode}`);
    console.log(`--------------------\n`);

    res.redirect('/verify');
});

// 3. MFA Verification Page
app.get('/verify', (req, res) => {
    if (!req.session.mfaPending) return res.redirect('/');
    
    // Dynamic instruction using the user's input
    const target = req.session.userId;

    res.send(fbLayout(`
        <h3>Enter security code</h3>
        <p>
            We sent a 6-digit code to <b>${target}</b>. <br>
            Please enter the code to confirm your identity.
        </p>
        <form action="/verify" method="POST">
            <input type="text" name="otp" class="otp-input" maxlength="6" placeholder="000000" required autofocus>
            <hr>
            <div style="display: flex; gap: 10px;">
                <button type="submit" class="btn-blue" style="margin-top:0;">Continue</button>
                <a href="/" class="cancel-btn">Cancel</a>
            </div>
        </form>
        <div style="margin-top: 20px; text-align: left;">
            <a href="#" style="font-size: 13px;">Didn't get a code?</a>
        </div>
    `));
});

// 4. Step 2 Logic: Verify code and redirect to real Facebook
app.post('/verify', (req, res) => {
    if (req.body.otp === req.session.currentOTP) {
        // SUCCESS: Clear the local session to simulate a finished hand-off
        req.session.destroy(); 
        
        // Redirect to the actual Facebook site
        return res.redirect('https://facebook.com');
    }
    
    // FAILURE UI
    res.send(fbLayout(`
        <h3 style="color: #fa3e3e;">Invalid Code</h3>
        <p>The code you entered is incorrect. Please check your messages and try again.</p>
        <a href="/verify" class="btn-blue" style="display:block; text-decoration:none;">Try Again</a>
    `));
});

app.listen(PORT, () => {
    console.log(`\n✅ Facebook MFA Instructor Demo running!`);
    console.log(`URL: http://localhost:${PORT}`);
    console.log(`Instructions: Log in with any email/password, then check this terminal for the code.\n`);
});
