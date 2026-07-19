export function triggerWeatherBoost() {
  window.dispatchEvent(new CustomEvent("fx-boost"));
}
