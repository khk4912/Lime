const contentScript = defineContentScript({
  matches: ['https://ci.me/*'],
  allFrames: true,
  async main() {
    const { RenderUIs } = await import('./render_buttons')
    RenderUIs()
  },
})

export default contentScript
