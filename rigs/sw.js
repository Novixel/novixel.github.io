// Replaces the old Rig Finder's offline worker. Phones that still have it check this file, get
// this one, and it clears the old app's saved copy (not the saved sites, which stay on the
// phone for the move to GoToRig), removes itself and reloads, so the page below shows.
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (event) {
    event.waitUntil((async function () {
        for (const k of await caches.keys()) {
            if (k.indexOf("rigs-shell-") === 0 || k === "rigs-data" || k === "rigs-tiles") await caches.delete(k);
        }
        await self.registration.unregister();
        const clients = await self.clients.matchAll({ type: "window" });
        clients.forEach(function (c) { c.navigate(c.url); });
    })());
});
