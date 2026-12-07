vim.pack.add({
	{ src = "https://github.com/j-hui/fidget.nvim" },
	-- floating cmdline, setup-less (needs ui2, enabled in config/options.lua)
	{ src = "https://github.com/rachartier/tiny-cmdline.nvim" },
	-- also used by plugins/editing.lua
	{ src = "https://github.com/nvim-mini/mini.nvim" },
})

require("fidget").setup({})

-- icons, replace nvim_web_devicons
require("mini.icons").setup()
MiniIcons.mock_nvim_web_devicons()

require("mini.indentscope").setup({
	symbol = "│",
	draw = {
		animation = require("mini.indentscope").gen_animation.none(),
	},
})

local hipatterns = require("mini.hipatterns")
hipatterns.setup({
	highlighters = {
		hex_color = hipatterns.gen_highlighter.hex_color(),
		fixme = { pattern = "FIXME", group = "MiniHipatternsFixme" },
		hack = { pattern = "HACK", group = "MiniHipatternsHack" },
		todo = { pattern = "TODO", group = "MiniHipatternsTodo" },
		note = { pattern = "NOTE", group = "MiniHipatternsNote" },
	},
})
