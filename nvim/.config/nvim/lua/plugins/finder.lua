vim.pack.add({
	{ src = "https://github.com/dmtrKovalenko/fff" },
})

vim.g.fff = {
	lazy_sync = true,
	prompt = "> ",
	prompt_vim_mode = true,
	debug = {
		enabled = true,
		show_scores = false,
		show_file_info = { file_info = false },
	},
}

vim.keymap.set("n", "<leader>sf", function()
	require("fff").find_files()
end)
vim.keymap.set("n", "<leader>sg", function()
	require("fff").live_grep()
end)
