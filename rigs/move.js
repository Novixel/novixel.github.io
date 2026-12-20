// The old Rig Finder (novixel.ca/rigs) kept saved sites on the phone, under this site's address.
// GoToRig lives at gotorig.ca, which can't read them, so this offers a one-tap move: the sites go
// to gotorig.ca inside the link (after the #, so they're never sent to any server) and GoToRig
// adds them to its own list. Nothing is deleted here.
(function () {
    "use strict";
    var KEY = "rigs-sites-v1";
    var box = document.getElementById("rigsMove");
    var sites = [];
    try {
        var parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
        if (Array.isArray(parsed)) sites = parsed;
    } catch (e) { sites = []; }
    if (box && sites.length) {
        var bytes = new TextEncoder().encode(JSON.stringify({ v: 1, sites: sites }));
        var bin = "";
        for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        var code = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        var link = box.querySelector("a");
        link.href = "https://gotorig.ca/#import=" + code;
        box.querySelector("[data-count]").textContent = sites.length === 1 ? "1 saved site" : sites.length + " saved sites";
        box.hidden = false;
    }
    // Retire the old app's offline copy so this page shows instead of it next time.
    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.getRegistrations().then(function (regs) {
            regs.forEach(function (r) { if (/\/rigs\/$/.test(r.scope)) r.unregister(); });
        }).catch(function () {});
    }
}());
