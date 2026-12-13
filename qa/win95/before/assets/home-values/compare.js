(() => {
  const previews = document.getElementById("previews");
  const stack = document.getElementById("stack");
  const windows = [...document.querySelectorAll(".frame-window")];
  let width = 1440;
  function resize() {
    windows.forEach(container => {
      const available = container.parentElement.clientWidth;
      const scale = Math.min(1, available / width);
      const frame = container.querySelector("iframe");
      frame.width = width;
      frame.height = 980;
      frame.style.width = width + "px";
      frame.style.height = "980px";
      frame.style.transform = "scale(" + scale + ")";
      container.style.width = width * scale + "px";
      container.style.height = 980 * scale + "px";
    });
  }
  function setStacked(stacked) {
    previews.classList.toggle("stacked", stacked);
    stack.setAttribute("aria-pressed", String(stacked));
    stack.textContent = stacked ? "Show side by side" : "Stack previews";
    resize();
  }
  document.querySelectorAll('input[name="width"]').forEach(input => {
    input.addEventListener("change", () => {
      if (input.checked) { width = Number(input.value); resize(); }
    });
  });
  stack.addEventListener("click", () => setStacked(!previews.classList.contains("stacked")));
  setStacked(matchMedia("(max-width: 800px)").matches);
  const observer = new ResizeObserver(resize);
  observer.observe(previews);
})();
