vim.pack.add({
	{ src = "https://github.com/neovim/nvim-lspconfig" },
	{ src = "https://github.com/b0o/SchemaStore.nvim" },
})

-- ts_ls needs the project's own TypeScript 6 or older; everything else (TypeScript 7+, or
-- no TypeScript installed) goes to tsc, which falls back to the global one
local function uses_ts_ls(bufnr)
	for dir in vim.fs.parents(vim.api.nvim_buf_get_name(bufnr)) do
		local pkg = dir .. "/node_modules/typescript/package.json"
		if vim.uv.fs_stat(pkg) then
			return vim.version.parse(vim.json.decode(vim.fn.readblob(pkg)).version).major < 7
		end
	end
	return false
end

for name, wanted in pairs({ ts_ls = true, tsc = false }) do
	local root_dir = vim.lsp.config[name].root_dir
	vim.lsp.config(name, {
		root_dir = function(bufnr, on_dir)
			if uses_ts_ls(bufnr) == wanted then
				root_dir(bufnr, on_dir)
			end
		end,
	})
end

-- lspconfig's oxlint calls on_dir(nil) when no oxlint or Vite+ config is found, which still starts it
local oxlint_root_dir = vim.lsp.config.oxlint.root_dir
vim.lsp.config("oxlint", {
	root_dir = function(bufnr, on_dir)
		oxlint_root_dir(bufnr, function(root)
			if root then
				on_dir(root)
			end
		end)
	end,
})

vim.lsp.enable({ "lua_ls", "gopls", "ts_ls", "tsc", "eslint", "biome", "oxlint" })

vim.api.nvim_create_autocmd("LspAttach", {
	group = vim.api.nvim_create_augroup("lsp_keymaps", { clear = true }),
	callback = function(args)
		local opts = { buffer = args.buf }
		vim.keymap.set("n", "<leader>gd", vim.lsp.buf.definition, opts)
		vim.keymap.set("n", "<leader>gD", vim.lsp.buf.declaration, opts)
		vim.keymap.set("n", "<leader>gi", vim.lsp.buf.implementation, opts)
		vim.keymap.set("n", "<leader>gt", vim.lsp.buf.type_definition, opts)
		vim.keymap.set("n", "<leader>gr", vim.lsp.buf.references, opts)
		vim.keymap.set("n", "<leader>h", vim.lsp.buf.hover, opts)
		vim.keymap.set("n", "<leader>rn", vim.lsp.buf.rename, opts)
		vim.keymap.set({ "n", "x" }, "<leader>ca", vim.lsp.buf.code_action, opts)
	end,
})
