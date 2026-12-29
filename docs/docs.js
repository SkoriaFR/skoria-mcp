for (const button of document.querySelectorAll('.bar button')) {
  const code = button.closest('.block').querySelector('code')
  button.setAttribute('aria-live','polite')
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent)
      button.textContent = 'Copié'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(code)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      button.textContent = 'Sélectionné'
    }
    setTimeout(() => {button.textContent = 'Copier'}, 1800)
  })
}
