/* ============================================================
   HOOD RP — Central configuration
   ------------------------------------------------------------
   Every value a maintainer may need to change lives here.
   Only verified values are filled in; leave a field empty
   rather than inventing a link, account or identifier.
   ============================================================ */

window.HOOD_CONFIG = {
  /* ---------- Brand ---------- */
  brandName: "HOOD RP",
  brandTagline: "سرور نقش‌آفرینی فارسی GTA V",
  copyrightYear: 2026,

  /* ---------- Discord (verified invite from the project) ---------- */
  discordInvite: "https://discord.com/invite/D5tRtaJn9g",

  /* ---------- Server connection (verified address from the project) ---------- */
  serverAddress: "connect.hoodrp.gg",
  maxPlayers: 64,

  /* ---------- Cfx.re live status (optional) ----------
     Put the real Cfx.re server identifier in cfxServerId to switch the
     status widgets from the honest "unavailable" state to live data.
     The page never guesses player counts, ping or uptime.            */
  cfxServerId: "",
  statusApiBase: "https://servers-frontend.fivem.net/api/servers/single/",

  /* ---------- Shop & support ---------- */
  shopUrl: "",          // e.g. https://store.example.com — empty = no external store
  supportUrl: "",       // e.g. direct link to the Discord ticket channel
  ticketsChannel: "#tickets",

  /* ---------- Social (only verified accounts) ---------- */
  social: {
    discord: "https://discord.com/invite/D5tRtaJn9g"
    // youtube: "",
    // instagram: "",
    // x: ""
  },

  /* ---------- News feed ----------
     Add entries to publish cards in the News section; the section shows a
     clean empty state while this array is empty. Never publish invented
     dates or changelogs.
     Example:
     { date: "1404/09/01", category: "به‌روزرسانی", title: "…",
       excerpt: "…", image: "assets/images/gallery/gallery-1.jpg",
       url: "https://discord.com/..." }
  ------------------------------------------------------------ */
  news: []
};
