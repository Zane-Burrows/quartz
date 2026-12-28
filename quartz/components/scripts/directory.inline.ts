// Tag directories: click a column heading to sort by it, again to reverse.
document.addEventListener("nav", () => {
  const table = document.querySelector<HTMLTableElement>(".directory table")
  if (!table) return
  const body = table.tBodies[0]
  const headings = [...table.querySelectorAll<HTMLElement>("thead th")]

  headings.forEach((heading, column) => {
    const button = heading.querySelector("button")!
    const sort = () => {
      const direction = heading.getAttribute("aria-sort") === "ascending" ? -1 : 1
      const value = (row: HTMLTableRowElement) => row.cells[column].dataset.sort ?? ""
      const rows = [...body.rows].sort((a, b) => {
        // Empty cells stay at the end either way.
        if (!value(a) || !value(b)) return Number(!value(a)) - Number(!value(b))
        return direction * value(a).localeCompare(value(b), undefined, { numeric: true })
      })
      body.append(...rows)
      headings.forEach((h) => h.removeAttribute("aria-sort"))
      heading.setAttribute("aria-sort", direction === 1 ? "ascending" : "descending")
    }
    button.addEventListener("click", sort)
    window.addCleanup(() => button.removeEventListener("click", sort))
  })
})
