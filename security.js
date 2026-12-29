// 29-Dec-2026 (Basan Sir via Rahul): HO dashboard + CEO logins stay signed in until they press Logout -
// no 30-minute idle logout, and closing/reopening the browser keeps the login ("tsplKeep", removed by Logout).
var TSPL_KEEP = ['main_ho.html', 'ceo.html'];
(function () {
    try {
        if (sessionStorage.getItem('userLoggedIn')) return;
        var k = JSON.parse(localStorage.getItem('tsplKeep') || 'null');
        if (!k || TSPL_KEEP.indexOf(k.redirect) < 0) return;
        sessionStorage.setItem('userLoggedIn', JSON.stringify({ username: k.username, redirect: k.redirect, keep: true }));
        var pg = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
        if (pg === 'index.html' && self === top) location.replace(k.redirect);
    } catch (e) {}
})();
// Phone-app sign-in (22-Dec-2026, approved by Rahul): pages opened from the TSPL App (?from=app) by a signed-in app user
// get a portal session, locked to the user's unit like the unit portals; HO app users get "m.html" (no Excel downloads).
(function () {
    try {
        /* 25-Dec-2026 (Rahul): any page opened inside the TSPL App (or from it in a new tab) uses the app sign-in - no second login */
        var inApp = /[?&]from=app\b/.test(location.search); try { inApp = inApp || (self !== top && top.location.host === location.host && /\/m\.html$/.test(top.location.pathname)); } catch (e) {}
        if (sessionStorage.getItem('userLoggedIn') || !localStorage.getItem('tsplToken')) return;
        if (!inApp && !/[?&]app=1\b/.test(location.search) && !(document.referrer && /\/m\.html|[?&]from=app\b/.test(document.referrer))) return;
        var au = JSON.parse(localStorage.getItem('tsplUser') || 'null') || {}, un = String(au.unit || '').toUpperCase();
        var red = ['FIPL', 'TS2', 'TS4', 'TS9', 'AP2'].indexOf(un) > -1 ? 'unit_' + un.toLowerCase() + '.html' : 'm.html';
        sessionStorage.setItem('userLoggedIn', JSON.stringify({ username: au.email || au.name || 'app', redirect: red, app: true }));
    } catch (e) {}
})();
// Merchant logins may only open the merchant portal and the FSA dashboard
(function () {
    try {
        var u = JSON.parse(sessionStorage.getItem('userLoggedIn') || 'null');
        var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
        if (u && u.redirect === 'att.html' && ['att.html', 'index.html', ''].indexOf(page) < 0) location.replace('att.html');
        if (u && u.redirect === 'audit.html' && ['audit.html', 'index.html', ''].indexOf(page) < 0) location.replace('audit.html');
        if (u && u.redirect === 'merchant.html' && ['merchant.html', 'fsa.html', 'index.html', ''].indexOf(page) < 0) location.replace('merchant.html');
    } catch (e) {}
})();

// =====================
// ENHANCED SECURITY
// =====================
(function() {
    'use strict';
    
    // Check if user is logged in (you might want to modify this based on your auth system)
    const isLoggedIn = sessionStorage.getItem('userLoggedIn');
    const currentPage = window.location.pathname.split('/').pop();
    
    // Define allowed pages without login (only index.html)
    const allowedPages = ['index.html'];
    
    // Redirect to index.html if not logged in and trying to access other pages
    if (!isLoggedIn && !allowedPages.includes(currentPage)) {
        window.location.href = "index.html";
        return; // Stop execution if redirecting
    }
    
    // Disable right-click context menu
    document.addEventListener("contextmenu", function(e) {
        e.preventDefault();
        return false;
    });
    
    // Disable text selection
    document.addEventListener("selectstart", function(e) {
        e.preventDefault();
        return false;
    });
    
    // Enhanced keyboard shortcuts protection
    document.addEventListener("keydown", function(e) {
        if (
            e.key === "F12" || 
            (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "J" || e.key === "C")) ||
            (e.ctrlKey && e.key === "U") ||
            (e.metaKey && e.altKey && e.key === "I") ||
            (e.metaKey && e.altKey && e.key === "J") ||
            (e.ctrlKey && e.key === "S") || // Prevent save
            (e.ctrlKey && e.key === "P")   // Prevent print
        ) {
            e.preventDefault();
            e.stopPropagation();
            return false;
        }
    });
    
    // Prevent going back using browser's back button
    if (self === top) history.pushState(null, null, location.href);   /* not inside the TSPL App viewer (it has its own Back) */
    if (self === top) window.onpopstate = function() {
        history.go(1);
        if (!sessionStorage.getItem('userLoggedIn') && !allowedPages.includes(currentPage)) {
            window.location.href = "index.html";
        }
    };
    
    // Protection against console access
    const noop = function() {};
    console.log = noop;
    console.warn = noop;
    console.error = noop;
    console.info = noop;
    console.debug = noop;
    
    // Override alert to prevent modification
    const originalAlert = window.alert;
    window.alert = function(message) {
        originalAlert(message);
    };
    
})();

// Enhanced logout function
function logout() {
    sessionStorage.removeItem('userLoggedIn');
    sessionStorage.removeItem('userData');
    sessionStorage.clear();
    localStorage.clear();
    window.location.href = "index.html";
}

// Session timeout (30 minutes)
let sessionTimeout;
function resetSessionTimer() {
    clearTimeout(sessionTimeout);
    try { var su = JSON.parse(sessionStorage.getItem('userLoggedIn') || 'null'); if (su && TSPL_KEEP.indexOf(su.redirect) > -1) return; } catch (e) {}   /* HO / CEO: never expire */
    sessionTimeout = setTimeout(function() {
        if (sessionStorage.getItem('userLoggedIn')) {
            alert('Session expired due to inactivity');
            logout();
        }
    }, 30 * 60 * 1000); // 30 minutes
}

// Reset timer on user activity
['mousemove', 'keypress', 'click', 'scroll', 'touchstart'].forEach(event => {
    document.addEventListener(event, resetSessionTimer, { passive: true });
});

// Initialize session timer
if (sessionStorage.getItem('userLoggedIn')) {
    resetSessionTimer();
}

// Protection against frame embedding
var _inMerchant = false; try { _inMerchant = self !== top && (/\/merchant\.html$/.test(top.location.pathname) || (/\/main_ho\.html$/.test(top.location.pathname) && /\/live\.html$/.test(location.pathname)) || (top.location.host === location.host && /\/(smp|ndash|prodctl)\.html$/.test(location.pathname)) || (top.location.host === location.host && /\/(audit|wip)\.html$/.test(location.pathname) && /[?&]embed=1\b/.test(location.search)) || (top.location.host === location.host && /\/m\.html$/.test(top.location.pathname))); } catch (e) {}
if (self !== top && !_inMerchant) {
    top.location = self.location;
}

// Additional security: Prevent navigation away without logout
window.addEventListener('beforeunload', function(e) {
    if (sessionStorage.getItem('userLoggedIn')) {
        // Optional: Add confirmation when leaving the site
        // e.preventDefault();
        // e.returnValue = '';
    }
});

// Detect URL changes (for SPA-like behavior)
let currentUrl = window.location.href;
setInterval(function() {
    if (window.location.href !== currentUrl) {
        currentUrl = window.location.href;
        const currentPage = window.location.pathname.split('/').pop();
        const isLoggedIn = sessionStorage.getItem('userLoggedIn');
        const allowedPages = ['index.html'];
        
        if (!isLoggedIn && !allowedPages.includes(currentPage)) {
            window.location.href = "index.html";
        }
    }
}, 100);
