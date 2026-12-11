/* @ds-bundle: {"format":4,"namespace":"RankCommand","components":[{"name":"Wordmark"},{"name":"Button"},{"name":"TextField"},{"name":"SegmentedControl"},{"name":"StepCard"},{"name":"GameTile"},{"name":"BotOption"},{"name":"VariableChip"},{"name":"TemplateEditor"},{"name":"Notice"},{"name":"ChatPreview"},{"name":"CommandOutput"}]} */
(function () {
  "use strict";
  var React = window.React;
  var h = React.createElement;
  var useState = React.useState, useRef = React.useRef, useEffect = React.useEffect;
  var seq = 0;
  var useId = React.useId || function () { var r = useRef(null); if (!r.current) { seq += 1; r.current = "rc" + seq; } return r.current; };

  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(" "); }
  function omit(obj, keys) { var o = Object.assign({}, obj); keys.forEach(function (k) { delete o[k]; }); return o; }

  /* ---------- data: games, bots, variables, presets ---------- */
  var API_BASE = "https://api.rankcommand.example/v1";

  /* Each game names its own variables: League of Legends has ranks and LP, Chess.com has ratings per time control.
     scopeVar is the variable that holds the Region / Time control choice. */
  var GAMES = [
    { id: "lol", name: "League of Legends", mono: "LoL", meta: "Riot ID · Rank · LP",
      idLabel: "Riot ID", placeholder: "nightowl#NA1", idHint: "Name and tag, with the # in between.", riotId: true,
      scopeLabel: "Region", scopeVar: "region", scopes: ["NA", "EUW", "EUNE", "KR", "BR", "OCE"],
      variables: ["player", "rank", "lp", "wins", "losses", "winrate", "region", "game"],
      sample: { rank: "Platinum II", lp: "63 LP", wins: "48", losses: "41", winrate: "54%" },
      presets: [
        { id: "straight", label: "Straight", template: "{player} is {rank} ({lp})" },
        { id: "hype", label: "Hype", template: "🔥 {rank} · {lp} · {winrate} win rate 🔥" },
        { id: "humble", label: "Humble", template: "Currently {rank} with {lp}. {wins}W {losses}L, we're working on it." }
      ] },
    { id: "chesscom", name: "Chess.com", mono: "CC", meta: "Username · Rating",
      idLabel: "Chess.com username", placeholder: "nightowl", idHint: "As it appears in your profile link, chess.com/member/…", riotId: false,
      scopeLabel: "Time control", scopeVar: "mode", scopes: ["Rapid", "Blitz", "Bullet", "Daily"],
      variables: ["player", "rating", "peak", "wins", "losses", "draws", "winrate", "mode", "game"],
      sample: { rating: "1,482", peak: "1,560", wins: "210", losses: "180", draws: "12", winrate: "52%" },
      presets: [
        { id: "straight", label: "Straight", template: "{player} is {rating} in {mode}" },
        { id: "hype", label: "Hype", template: "♟️ {mode} {rating} · peak {peak} ♟️" },
        { id: "humble", label: "Humble", template: "{rating} in {mode}. Peak was {peak}, we don't talk about it." }
      ] }
  ];

  var BOTS = [
    { id: "nightbot", name: "Nightbot", limit: 400, syntax: "$(urlfetch URL)", build: function (u) { return "!commands add !rank $(urlfetch " + u + ")"; } },
    { id: "streamelements", name: "StreamElements", limit: 500, syntax: "${customapi.URL}", build: function (u) { return "!cmd add rank ${customapi." + u + "}"; } },
    { id: "fossabot", name: "Fossabot", limit: 500, syntax: "$(customapi URL)", build: function (u) { return "!addcmd !rank $(customapi " + u + ")"; } }
  ];

  function asGame(game) { return typeof game === "string" ? findGame(game) : (game || GAMES[0]); }
  function findGame(id) { return GAMES.filter(function (g) { return g.id === id; })[0] || GAMES[0]; }
  function findBot(id) { return BOTS.filter(function (b) { return b.id === id; })[0] || BOTS[0]; }
  function samplePlayer(game) { return asGame(game).placeholder; }

  /* Variables in the template that the game doesn't have, e.g. ["lp"] after switching to Chess.com. */
  function unknownVariables(template, game) {
    var g = asGame(game), out = [];
    String(template || "").replace(/\{(\w+)\}/g, function (m, k) { if (g.variables.indexOf(k) < 0 && out.indexOf(k) < 0) out.push(k); return m; });
    return out;
  }

  /* When the game changes: a preset becomes the same preset for the new game; anything else is kept as written. */
  function carryTemplate(template, fromGame, toGame) {
    var from = asGame(fromGame), to = asGame(toGame);
    var hit = from.presets.filter(function (p) { return p.template === template; })[0];
    if (!hit) return template;
    return (to.presets.filter(function (p) { return p.id === hit.id; })[0] || to.presets[0]).template;
  }

  function renderTemplate(template, game, scope, player) {
    var g = asGame(game);
    var vals = Object.assign({}, g.sample, { player: player || samplePlayer(g), game: g.name });
    vals[g.scopeVar] = scope || g.scopes[0];
    return String(template || "").replace(/\{(\w+)\}/g, function (m, k) {
      return g.variables.indexOf(k) >= 0 && Object.prototype.hasOwnProperty.call(vals, k) ? vals[k] : m;
    });
  }

  function buildUrl(game, scope, player, template) {
    var g = asGame(game);
    return API_BASE + "/" + g.id + "/" + encodeURIComponent(String(scope || g.scopes[0]).toLowerCase()) + "/" +
      encodeURIComponent(player || samplePlayer(g)) + "?msg=" + encodeURIComponent(template || "");
  }

  function buildCommand(opts) {
    var bot = typeof opts.bot === "string" ? findBot(opts.bot) : opts.bot;
    return bot.build(buildUrl(opts.game, opts.scope, opts.player, opts.template));
  }

  /* ---------- icons (stand-ins for lucide-react) ---------- */
  var PATHS = {
    copy: [["rect", { x: 9, y: 9, width: 12, height: 12, rx: 1 }], ["path", { d: "M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" }]],
    check: [["path", { d: "M20 6 9 17l-5-5" }]],
    alert: [["circle", { cx: 12, cy: 12, r: 9 }], ["path", { d: "M12 8v4M12 16h.01" }]],
    warn: [["path", { d: "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" }], ["path", { d: "M12 9v4M12 17h.01" }]],
    ok: [["circle", { cx: 12, cy: 12, r: 9 }], ["path", { d: "m8.5 12 2.5 2.5 4.5-5" }]],
    info: [["circle", { cx: 12, cy: 12, r: 9 }], ["path", { d: "M12 11v5M12 8h.01" }]],
    spinner: [["path", { d: "M21 12a9 9 0 1 1-6.2-8.6" }]],
    reset: [["path", { d: "M3 12a9 9 0 1 0 3-6.7L3 8" }], ["path", { d: "M3 3v5h5" }]],
    spark: [["path", { d: "M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M6.3 17.7l2.5-2.5M15.2 8.8l2.5-2.5" }]],
    plus: [["path", { d: "M12 5v14M5 12h14" }]],
    search: [["circle", { cx: 11, cy: 11, r: 7 }], ["path", { d: "m20 20-3.5-3.5" }]]
  };
  function Icon(props) {
    var parts = PATHS[props.name] || [];
    return h("svg", { className: cx("rc-icon", props.spin && "rc-spin", props.className), viewBox: "0 0 24 24", "aria-hidden": "true" },
      parts.map(function (p, i) { return h(p[0], Object.assign({ key: i }, p[1])); }));
  }

  /* ---------- Wordmark ---------- */
  function Wordmark(props) {
    return h("span", { className: cx("rc-mark", props.size === "lg" && "rc-mark-lg"), role: "img", "aria-label": "Rank Command" },
      h("span", { className: "rc-mark-bang", "aria-hidden": "true" }, "!"),
      props.compact ? null : h("span", { className: "rc-mark-name", "aria-hidden": "true" }, "Rank Command"));
  }

  /* ---------- Button ---------- */
  function Button(props) {
    var variant = props.variant || "secondary", size = props.size || "md";
    var rest = omit(props, ["variant", "size", "icon", "loading", "block", "className", "children"]);
    return h("button", Object.assign({ type: "button" }, rest, {
      className: cx("rc-cut", "rc-btn", "rc-btn-" + variant, size !== "md" && "rc-btn-" + size, props.block && "rc-btn-block", props.className),
      disabled: props.disabled || props.loading, "aria-busy": props.loading ? "true" : undefined
    }),
      props.loading ? h(Icon, { name: "spinner", spin: true }) : (props.icon ? h(Icon, { name: props.icon }) : null),
      h("span", null, props.children));
  }

  /* ---------- TextField ---------- */
  function TextField(props) {
    var id = useId(), hintId = id + "-hint";
    var msg = props.error || props.hint;
    return h("div", { className: "rc-field", style: props.style },
      h("label", { className: "rc-label", htmlFor: id }, props.label),
      h("input", {
        id: id, className: cx("rc-input", props.mono && "rc-input-mono"), value: props.value, placeholder: props.placeholder,
        onChange: function (e) { if (props.onChange) props.onChange(e.target.value); },
        "aria-invalid": props.error ? "true" : undefined, "aria-describedby": msg ? hintId : undefined,
        autoComplete: "off", spellCheck: false
      }),
      msg ? h("div", { id: hintId, className: cx("rc-hint", props.error && "rc-hint-error") },
        props.error ? h(Icon, { name: "alert" }) : null, msg) : null);
  }

  /* ---------- SegmentedControl ---------- */
  function SegmentedControl(props) {
    var id = useId();
    var opts = (props.options || []).map(function (o) { return typeof o === "string" ? { value: o, label: o } : o; });
    var refs = useRef([]);
    function onKey(e, i) {
      var d = (e.key === "ArrowRight" || e.key === "ArrowDown") ? 1 : (e.key === "ArrowLeft" || e.key === "ArrowUp") ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      var n = (i + d + opts.length) % opts.length;
      if (props.onChange) props.onChange(opts[n].value);
      if (refs.current[n]) refs.current[n].focus();
    }
    var sel = Math.max(0, opts.findIndex(function (o) { return o.value === props.value; }));
    return h("div", { className: "rc-field" },
      props.label ? h("span", { className: "rc-label", id: id }, props.label) : null,
      h("div", { className: "rc-seg", role: "radiogroup", "aria-labelledby": props.label ? id : undefined, "aria-label": props.label ? undefined : props["aria-label"] },
        opts.map(function (o, i) {
          var on = i === sel;
          return h("button", {
            key: o.value, type: "button", role: "radio", "aria-checked": on ? "true" : "false", tabIndex: on ? 0 : -1,
            ref: function (el) { refs.current[i] = el; }, className: "rc-seg-opt",
            onClick: function () { if (props.onChange) props.onChange(o.value); }, onKeyDown: function (e) { onKey(e, i); }
          }, o.label);
        })));
  }

  /* ---------- StepCard ---------- */
  function StepCard(props) {
    var status = props.status || "idle";
    var num = String(props.step || 1).padStart(2, "0");
    var titleId = useId();
    return h("section", { className: cx("rc-step", "rc-step-" + status, props.className), "aria-labelledby": titleId },
      h("header", { className: "rc-step-head" },
        h("span", { className: "rc-step-num", "aria-hidden": "true" }, num),
        h("div", { className: "rc-step-titles" },
          h("div", { className: "rc-overline" }, props.kicker ? "// " + props.kicker : "Step " + num),
          h("h2", { className: "rc-step-title", id: titleId }, props.title),
          props.description ? h("p", { className: "rc-step-desc" }, props.description) : null),
        status === "done" ? h("span", { className: "rc-tag rc-tag-done" }, h(Icon, { name: "check" }), "Done")
          : status === "active" ? h("span", { className: "rc-tag rc-tag-active" }, "Current") : null),
      h("div", { className: "rc-step-body" }, props.children));
  }

  /* ---------- GameTile ---------- */
  function GameTile(props) {
    var g = props.game || GAMES[0];
    var meta = props.meta || g.meta;
    return h("button", {
      type: "button", role: "radio", "aria-checked": props.selected ? "true" : "false", tabIndex: props.tabIndex,
      className: cx("rc-cut", "rc-tile"), onClick: props.onSelect, onKeyDown: props.onKeyDown, ref: props.buttonRef
    },
      h("span", { className: "rc-tile-mono", "aria-hidden": "true" }, g.mono),
      h("span", { className: "rc-tile-text" },
        h("span", { className: "rc-tile-name" }, g.name),
        h("span", { className: "rc-tile-meta" }, meta)),
      props.selected ? h("span", { className: "rc-tile-flag", "aria-hidden": "true" }, h(Icon, { name: "check" }), "Selected") : null);
  }

  /* ---------- BotOption ---------- */
  function BotOption(props) {
    var b = props.bot || BOTS[0];
    return h("button", {
      type: "button", role: "radio", "aria-checked": props.selected ? "true" : "false", tabIndex: props.tabIndex,
      className: "rc-bot", onClick: props.onSelect, onKeyDown: props.onKeyDown, ref: props.buttonRef
    },
      h("span", { className: "rc-radio", "aria-hidden": "true" }),
      h("span", { className: "rc-bot-main" },
        h("span", { className: "rc-bot-name" }, b.name),
        h("span", { className: "rc-bot-syntax" }, b.syntax)),
      h("span", { className: "rc-bot-limit" }, b.limit + " chars"));
  }

  /* ---------- VariableChip ---------- */
  function VariableChip(props) {
    var label = "{" + props.name + "}";
    if (!props.onInsert) return h("span", { className: "rc-chip rc-chip-static" }, label);
    return h("button", { type: "button", className: "rc-chip", onClick: function () { props.onInsert(label); }, "aria-label": "Insert " + label },
      h(Icon, { name: "plus" }), label);
  }

  /* ---------- TemplateEditor ---------- */
  function TemplateEditor(props) {
    var id = useId();
    var ta = useRef(null);
    var value = props.value || "";
    var limit = props.limit || 500;
    var len = props.renderedLength != null ? props.renderedLength : value.length;
    var state = len > limit ? "over" : len > limit * 0.9 ? "near" : "ok";
    function change(v) { if (props.onChange) props.onChange(v); }
    function insert(token) {
      var el = ta.current;
      var start = el ? el.selectionStart : value.length, end = el ? el.selectionEnd : value.length;
      var next = value.slice(0, start) + token + value.slice(end);
      change(next);
      requestAnimationFrame(function () { if (el) { el.focus(); el.setSelectionRange(start + token.length, start + token.length); } });
    }
    return h("div", { className: "rc-tpl" },
      h("div", { className: "rc-tpl-top" },
        h("label", { className: "rc-label", htmlFor: id }, props.label || "Message"),
        h("span", { className: cx("rc-count", "rc-count-" + state), id: id + "-count", "aria-live": "polite" },
          state === "over" ? h(Icon, { name: "warn" }) : null,
          len + " / " + limit + (state === "over" ? " · over limit" : ""))),
      h("div", { className: "rc-tpl-chips", role: "group", "aria-label": "Insert a variable" },
        (props.variables || GAMES[0].variables).map(function (v) { return h(VariableChip, { key: v, name: v, onInsert: insert }); })),
      h("textarea", { id: id, ref: ta, className: "rc-textarea", value: value, rows: 3, spellCheck: false, "aria-describedby": id + "-count",
        onChange: function (e) { change(e.target.value); } }),
      h("div", { className: "rc-tpl-presets" },
        h("span", { className: "rc-overline" }, "Presets"),
        (props.presets || GAMES[0].presets).map(function (p) {
          return h(Button, { key: p.id, size: "sm", variant: "ghost", icon: "spark", onClick: function () { change(p.template); } }, p.label);
        }),
        props.onReset ? h(Button, { size: "sm", variant: "ghost", icon: "reset", onClick: props.onReset }, "Reset") : null));
  }

  /* ---------- Notice ---------- */
  var TONE_ICON = { success: "ok", warning: "warn", danger: "alert", info: "info" };
  function Notice(props) {
    var tone = props.tone || "info";
    return h("div", { className: cx("rc-notice", "rc-notice-" + tone), role: tone === "danger" ? "alert" : "status" },
      h(Icon, { name: TONE_ICON[tone] }),
      h("div", { className: "rc-notice-text" },
        h("div", { className: "rc-notice-title" }, props.title),
        props.children ? h("div", { className: "rc-notice-body" }, props.children) : null));
  }

  /* ---------- ChatPreview ---------- */
  function ChatPreview(props) {
    var bot = props.botName || "Nightbot";
    var viewer = props.viewer || "lurker_42";
    var trigger = props.trigger || "!rank";
    return h("div", { className: "rc-well rc-panel" },
      h("div", { className: "rc-panel-head" },
        h("span", { className: "rc-overline" }, "Chat preview"),
        h("span", { className: "rc-status" }, "Sample data")),
      h("div", { className: "rc-chat-log", "aria-live": "polite" },
        h("div", { className: "rc-msg" },
          h("span", { className: "rc-msg-time" }, "21:04"),
          h("span", { className: "rc-msg-name rc-msg-viewer" }, viewer), ": ", trigger),
        h("div", { className: "rc-msg rc-msg-new", key: props.reply },
          h("span", { className: "rc-msg-time" }, "21:04"),
          h("span", { className: "rc-msg-badge" }, "Bot"),
          h("span", { className: "rc-msg-name rc-msg-bot" }, bot), ": ",
          props.loading ? h("span", { className: "rc-skeleton", "aria-label": "Loading" }) : (props.reply || ""))));
  }

  /* ---------- CommandOutput ---------- */
  function CommandOutput(props) {
    var _s = useState(false), copied = _s[0], setCopied = _s[1];
    useEffect(function () { if (!copied) return; var t = setTimeout(function () { setCopied(false); }, 2000); return function () { clearTimeout(t); }; }, [copied]);
    var cmd = props.command || "";
    var m = /^(![^\s]+(?:\s+[^\s$({]+)*)\s/.exec(cmd);
    var head = m ? m[1] : "";
    var tail = head ? cmd.slice(head.length) : cmd;
    function copy() {
      try { if (navigator.clipboard) navigator.clipboard.writeText(cmd); } catch (e) { /* preview frames may block clipboard */ }
      setCopied(true);
      if (props.onCopy) props.onCopy(cmd);
    }
    return h("div", { className: "rc-well rc-panel rc-out" },
      h("div", { className: "rc-panel-head" },
        h("span", { className: "rc-overline" }, "Your command"),
        props.botName ? h("span", { className: "rc-status" }, props.botName) : null),
      h("pre", { className: "rc-out-code" }, cmd ? [head ? h("span", { key: "k", className: "rc-out-kw" }, head) : null, tail] : h("span", { className: "rc-out-empty" }, "Your command shows up here.")),
      h("div", { className: "rc-out-foot" },
        h(Button, { variant: "primary", size: "lg", block: true, icon: copied ? "check" : "copy", disabled: props.disabled || !cmd, onClick: copy },
          copied ? "Copied" : "Copy command"),
        h("p", { className: "rc-caption" }, props.disabled ? (props.missing || "Finish the steps to get your command.")
          : "Paste it in your Twitch chat as the streamer or a mod.")));
  }

  window.RankCommand = {
    Wordmark: Wordmark, Button: Button, TextField: TextField, SegmentedControl: SegmentedControl, StepCard: StepCard,
    GameTile: GameTile, BotOption: BotOption, VariableChip: VariableChip, TemplateEditor: TemplateEditor, Notice: Notice,
    ChatPreview: ChatPreview, CommandOutput: CommandOutput, Icon: Icon,
    games: GAMES, bots: BOTS, apiBase: API_BASE,
    findGame: findGame, findBot: findBot, unknownVariables: unknownVariables, carryTemplate: carryTemplate,
    renderTemplate: renderTemplate, buildUrl: buildUrl, buildCommand: buildCommand
  };
})();
