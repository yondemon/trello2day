// Utilidades puras: texto, fechas, color y búsqueda en arrays.

function findObjectByAttribute(items, attribute, value) {
  for (let i = 0; i < items.length; i++) {
    if (items[i][attribute] === value) {
      return items[i];
    }
  }
  return false;
}

const slugCache = new Map();

function slugify(str) {
  const original = str;
  if (slugCache.has(original)) return slugCache.get(original);
  str = str.replace(/^\s+|\s+$/g, ""); // trim
  str = str.toLowerCase();

  // remove accents, swap ñ for n, etc
  const from = "àáäâèéëêìíïîòóöôùúüûñç·/_,:;";
  const to = "aaaaeeeeiiiioooouuuunc------";
  for (let i = 0, l = from.length; i < l; i++) {
    str = str.replace(new RegExp(from.charAt(i), "g"), to.charAt(i));
  }

  str = str
    .replace(/[^a-z0-9 -]/g, "") // remove invalid chars
    .replace(/\s+/g, "-") // collapse whitespace and replace by -
    .replace(/-+/g, "-"); // collapse dashes

  slugCache.set(original, str);
  return str;
}

const truncateName = (name, maxLength = BOARD_NAME_MAX_LENGTH) =>
  name.length > maxLength
    ? { text: name.slice(0, maxLength) + "...", title: name }
    : { text: name, title: null };

const escapeHtml = (str) =>
  String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const titleAttr = (title) => (title ? ` title="${escapeHtml(title)}"` : "");

function getCorrectTextColor(hex) {
  /*
    From this W3C document: http://www.webmasterworld.com/r.cgi?f=88&d=9769&url=http://www.w3.org/TR/AERT#color-contrast
    Color brightness is determined by the following formula: 
    ((Red value X 299) + (Green value X 587) + (Blue value X 114)) / 1000
    */
  const threshold = 130; /* about half of 256. Lower threshold equals more dark text on dark background  */
  const rgb = parseInt(hex.charAt(0) == "#" ? hex.substring(1, 7) : hex.substring(0, 6), 16);
  const hRed = (rgb >> 16) & 255;
  const hGreen = (rgb >> 8) & 255;
  const hBlue = rgb & 255;

  const cBrightness = (hRed * 299 + hGreen * 587 + hBlue * 114) / 1000;

  return cBrightness > threshold ? "#000000" : "#ffffff";
}

function formatDate(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
