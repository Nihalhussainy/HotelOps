(function() {
    // 1. Configuration & Constants
    let primaryTokenKey = '';
    const pathname = window.location.pathname;
    
    if (pathname.includes('waiter.html')) {
        primaryTokenKey = 'authToken_8081';
    } else if (pathname.includes('kds.html')) {
        primaryTokenKey = 'authToken_8082';
    } else if (pathname.includes('cashier.html')) {
        primaryTokenKey = 'authToken_8083';
    } else if (pathname.includes('manager.html')) {
        primaryTokenKey = 'authToken_8084';
    }

    function checkAuthenticated() {
        if (pathname.includes('manager.html')) {
            return localStorage.getItem('authToken_8084') !== null && localStorage.getItem('authToken_8081') !== null;
        }
        return localStorage.getItem(primaryTokenKey) !== null;
    }

    // IMMEDIATELY HIDE BODY CONTENTS IF NOT LOGGED IN
    // Since auth.js is loaded in the <head>, this executes before the body is parsed
    if (!checkAuthenticated()) {
        const style = document.createElement('style');
        style.id = 'auth-hide-body-style';
        style.textContent = 'body > *:not(.auth-overlay) { display: none !important; }';
        document.head.appendChild(style);
    }

    // 2. UI Injections (CSS & HTML)
    window.addEventListener('DOMContentLoaded', () => {
        if (!document.querySelector('link[href*="fonts.googleapis.com"]')) {
            const fontLink = document.createElement('link');
            fontLink.href = 'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&display=swap';
            fontLink.rel = 'stylesheet';
            document.head.appendChild(fontLink);
        }

        injectCSS();
        injectHTML();
        
        if (!checkAuthenticated()) {
            showLoginOverlay();
        } else {
            injectLogoutButton();
        }
    });

    function injectCSS() {
        const css = `
            .auth-overlay {
                position: fixed;
                top: 0; left: 0; right: 0; bottom: 0;
                background: radial-gradient(circle at center, rgba(15, 23, 42, 0.96), rgba(15, 23, 42, 0.99));
                z-index: 999999;
                display: none;
                align-items: center;
                justify-content: center;
                backdrop-filter: blur(24px);
                -webkit-backdrop-filter: blur(24px);
                font-family: 'Outfit', sans-serif;
            }
            .auth-card {
                background: rgba(30, 41, 59, 0.5);
                border: 1px solid rgba(255, 255, 255, 0.08);
                padding: 2.5rem;
                border-radius: 20px;
                width: 90%;
                max-width: 420px;
                box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6);
                animation: authCardFade 0.4s cubic-bezier(0.16, 1, 0.3, 1);
            }
            @keyframes authCardFade {
                from { opacity: 0; transform: scale(0.96) translateY(12px); }
                to { opacity: 1; transform: scale(1) translateY(0); }
            }
            .auth-header {
                text-align: center;
                margin-bottom: 2.25rem;
            }
            .auth-header h2 {
                font-size: 1.85rem;
                font-weight: 700;
                color: #ffffff;
                margin-bottom: 0.5rem;
                letter-spacing: -0.5px;
            }
            .auth-header p {
                font-size: 0.9rem;
                color: #94a3b8;
            }
            .auth-form-group {
                margin-bottom: 1.5rem;
            }
            .auth-form-group label {
                display: block;
                font-size: 0.75rem;
                font-weight: 600;
                text-transform: uppercase;
                color: #94a3b8;
                margin-bottom: 0.5rem;
                letter-spacing: 0.75px;
            }
            .auth-input {
                width: 100%;
                background: rgba(15, 23, 42, 0.75);
                border: 1px solid rgba(255, 255, 255, 0.08);
                padding: 0.85rem 1.1rem;
                border-radius: 10px;
                color: #f8fafc;
                font-size: 0.95rem;
                outline: none;
                transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                font-family: inherit;
            }
            .auth-input:focus {
                border-color: #6366f1;
                box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.25);
                background: rgba(15, 23, 42, 0.9);
            }
            .auth-btn {
                width: 100%;
                background: #6366f1;
                color: #ffffff;
                border: none;
                padding: 0.9rem;
                border-radius: 10px;
                font-size: 1rem;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s;
                font-family: inherit;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 0.75rem;
                box-shadow: 0 4px 12px rgba(99, 102, 241, 0.25);
            }
            .auth-btn:hover {
                background: #4f46e5;
                transform: translateY(-1px);
                box-shadow: 0 6px 16px rgba(99, 102, 241, 0.35);
            }
            .auth-btn:active {
                transform: translateY(0);
            }
            .auth-btn:disabled {
                background: #334155;
                color: #64748b;
                cursor: not-allowed;
                transform: none;
                box-shadow: none;
            }
            .auth-error {
                background: rgba(239, 68, 68, 0.1);
                border: 1px solid rgba(239, 68, 68, 0.25);
                color: #f87171;
                padding: 0.85rem;
                border-radius: 10px;
                font-size: 0.85rem;
                margin-bottom: 1.5rem;
                display: none;
                animation: authErrorShake 0.35s ease-in-out;
            }
            @keyframes authErrorShake {
                0%, 100% { transform: translateX(0); }
                20%, 60% { transform: translateX(-4px); }
                40%, 80% { transform: translateX(4px); }
            }
            .auth-spinner {
                width: 18px;
                height: 18px;
                border: 2.5px solid rgba(255, 255, 255, 0.3);
                border-radius: 50%;
                border-top-color: #ffffff;
                animation: authSpin 0.75s linear infinite;
                display: none;
            }
            @keyframes authSpin {
                to { transform: rotate(360deg); }
            }
            .auth-logout-btn {
                position: fixed;
                bottom: 1rem;
                right: 1rem;
                z-index: 99999;
                background: rgba(239, 68, 68, 0.1);
                border: 1px solid rgba(239, 68, 68, 0.25);
                color: #f87171;
                padding: 0.45rem 0.9rem;
                border-radius: 8px;
                font-size: 0.75rem;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s;
                font-family: 'Outfit', sans-serif;
                backdrop-filter: blur(8px);
                -webkit-backdrop-filter: blur(8px);
            }
            .auth-logout-btn:hover {
                background: rgba(239, 68, 68, 0.2);
                color: #fca5a5;
                border-color: rgba(239, 68, 68, 0.4);
                transform: translateY(-1px);
            }
        `;
        const style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);
    }

    function injectHTML() {
        const terminalName = pathname.includes('waiter.html') ? 'Waiter Floor Terminal' :
                             pathname.includes('kds.html') ? 'Kitchen Prep Board' :
                             pathname.includes('cashier.html') ? 'Cashier Settlement Terminal' :
                             pathname.includes('manager.html') ? 'Manager Admin Console' : 'POS Dashboard';

        const html = `
            <div class="auth-overlay" id="auth-overlay">
                <div class="auth-card">
                    <div class="auth-header">
                        <h2>HotelPOS Sign In</h2>
                        <p>Authorized access to ${terminalName}</p>
                    </div>
                    <div class="auth-error" id="auth-error"></div>
                    <form id="auth-form" onsubmit="event.preventDefault();">
                        <div class="auth-form-group">
                            <label for="auth-username">Username</label>
                            <input type="text" id="auth-username" class="auth-input" placeholder="Enter any username" required autocomplete="username">
                        </div>
                        <div class="auth-form-group">
                            <label for="auth-password">Password</label>
                            <input type="password" id="auth-password" class="auth-input" placeholder="Enter any password" required autocomplete="current-password">
                        </div>
                        <button type="submit" class="auth-btn" id="auth-submit-btn">
                            <span class="auth-spinner" id="auth-spinner"></span>
                            <span id="auth-btn-text">Authenticate</span>
                        </button>
                    </form>
                </div>
            </div>
        `;
        
        const div = document.createElement('div');
        div.innerHTML = html;
        document.body.appendChild(div.firstElementChild);

        document.getElementById('auth-form').addEventListener('submit', handleLoginSubmit);
    }

    function injectLogoutButton() {
        if (document.getElementById('auth-logout-btn')) return;
        const btn = document.createElement('button');
        btn.id = 'auth-logout-btn';
        btn.className = 'auth-logout-btn';
        btn.innerHTML = '🔑 Sign Out';
        btn.onclick = () => {
            clearSessionAndShowLogin();
        };
        document.body.appendChild(btn);
    }

    function showLoginOverlay() {
        const overlay = document.getElementById('auth-overlay');
        if (overlay) {
            overlay.style.display = 'flex';
        }
        const logoutBtn = document.getElementById('auth-logout-btn');
        if (logoutBtn) {
            logoutBtn.style.display = 'none';
        }
    }

    function hideLoginOverlay() {
        const overlay = document.getElementById('auth-overlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
        injectLogoutButton();
        const logoutBtn = document.getElementById('auth-logout-btn');
        if (logoutBtn) {
            logoutBtn.style.display = 'block';
        }
    }

    function clearSessionAndShowLogin() {
        if (pathname.includes('manager.html')) {
            localStorage.removeItem('authToken_8084');
            localStorage.removeItem('authToken_8081');
        } else {
            localStorage.removeItem(primaryTokenKey);
        }
        window.location.reload();
    }

    function handleLoginSubmit(e) {
        e.preventDefault();
        const errorDiv = document.getElementById('auth-error');
        const submitBtn = document.getElementById('auth-submit-btn');
        const spinner = document.getElementById('auth-spinner');
        const btnText = document.getElementById('auth-btn-text');
        
        errorDiv.style.display = 'none';
        submitBtn.disabled = true;
        spinner.style.display = 'block';
        btnText.innerText = 'Verifying credentials...';
        
        setTimeout(() => {
            // ACCEPT ANY CREDENTIALS
            localStorage.setItem(primaryTokenKey, 'mock-authenticated-token');
            if (pathname.includes('manager.html')) {
                localStorage.setItem('authToken_8081', 'mock-authenticated-token');
            }
            hideLoginOverlay();
            window.location.reload();
        }, 500); // 500ms feel-good delay
    }
})();
