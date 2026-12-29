// The home page shows one prompt a day, changing at the reader's own midnight.
document.addEventListener("nav", () => {
  const prompts = [...document.querySelectorAll<HTMLElement>(".daily-prompt .prompt")]
  if (prompts.length === 0) return
  const now = new Date()
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000
  prompts.forEach((prompt, i) => (prompt.hidden = i !== day % prompts.length))
})

document.addEventListener("nav", () => {
  const garden = document.querySelector<HTMLElement>("article.garden")
  if (!garden) return

  const buttons = [...garden.querySelectorAll<HTMLButtonElement>("[data-filter] button")]
  const cards = [...garden.querySelectorAll<HTMLElement>(".note-card")]
  const count = garden.querySelector<HTMLElement>(".count")!
  const noMatch = garden.querySelector<HTMLElement>(".no-match")!

  const update = () => {
    const chosen = buttons.filter((b) => b.getAttribute("aria-pressed") === "true")
    let shown = 0
    for (const card of cards) {
      const matches = chosen.every((b) => {
        const name = b.closest<HTMLElement>("[data-filter]")!.dataset.filter!
        const value = card.dataset[name] ?? ""
        return value.split("|").includes(b.value)
      })
      card.hidden = !matches
      if (matches) shown++
    }
    count.textContent = `${shown} ${shown === 1 ? "note" : "notes"}`
    noMatch.hidden = shown > 0
  }

  const toggle = (e: Event) => {
    const button = e.currentTarget as HTMLButtonElement
    const wasPressed = button.getAttribute("aria-pressed") === "true"
    for (const other of buttons) {
      if (other.parentElement === button.parentElement) other.setAttribute("aria-pressed", "false")
    }
    button.setAttribute("aria-pressed", String(!wasPressed))
    update()
  }
  const clear = () => {
    buttons.forEach((b) => b.setAttribute("aria-pressed", "false"))
    update()
  }

  const clearButton = noMatch.querySelector("button")!
  buttons.forEach((b) => b.addEventListener("click", toggle))
  clearButton.addEventListener("click", clear)
  window.addCleanup(() => {
    buttons.forEach((b) => b.removeEventListener("click", toggle))
    clearButton.removeEventListener("click", clear)
  })
})
