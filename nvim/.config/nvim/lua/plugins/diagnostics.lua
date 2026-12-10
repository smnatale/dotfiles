vim.pack.add({
	{ src = "https://github.com/rachartier/tiny-inline-diagnostic.nvim" },
})

vim.diagnostic.config({
	underline = {
		severity = { min = vim.diagnostic.severity.INFO },
	},
	virtual_text = false,
	update_in_insert = false,
	severity_sort = true,
	signs = {
		text = {
			[vim.diagnostic.severity.ERROR] = "",
			[vim.diagnostic.severity.WARN] = "",
			[vim.diagnostic.severity.HINT] = "",
			[vim.diagnostic.severity.INFO] = "",
		},
	},
})

require("tiny-inline-diagnostic").setup({
	preset = "classic",
	options = {
		use_icons_from_diagnostic = true,
		multilines = {
			enabled = true,
		},
	},
})
