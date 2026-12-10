vim.pack.add({
	{ src = "https://github.com/lewis6991/gitsigns.nvim" },
	{ src = "https://github.com/CoreyKaylor/diffbandit.nvim" },
	-- review comments, setup-less
	{ src = "https://github.com/smnatale/remark.nvim" },
})

require("gitsigns").setup({
	current_line_blame = true,
})

require("remark").setup({
	open = "current",
	github = {
		mode = "run",
		open = true,
	},
})

require("diffbandit").setup({
	git = {
		panel = {
			width = 30,
			view = "tree",
		},
	},
})

vim.keymap.set("n", "<leader>db", ":DiffBanditCommitPanel<cr>", { silent = true })

vim.keymap.set("n", "<leader>rc", ":RemarkComment<cr>", { silent = true })
vim.keymap.set("v", "rc", ":'<,'>RemarkComment<cr>", { silent = true })
vim.keymap.set("n", "<leader>rd", ":RemarkDone<cr>", { silent = true })
