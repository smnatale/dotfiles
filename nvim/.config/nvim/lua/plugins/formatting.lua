vim.pack.add({
	{ src = "https://github.com/stevearc/conform.nvim" },
})

require("conform").setup({
	format_on_save = {
		timeout_ms = 5000,
		lsp_format = "fallback",
	},
})

require("conform").formatters_by_ft.lua = { "stylua" }
require("conform").formatters_by_ft.go = { "goimports" }

require("conform").formatters.vp_fmt = {
	command = require("conform.util").from_node_modules("vp"),
	args = { "fmt", "--stdin-filepath", "$FILENAME" },
	-- run from the package.json that depends on vite-plus; none found = skipped, falls through to prettier
	cwd = function(_, ctx)
		return vim.fs.root(ctx.dirname, function(name, path)
			return name == "package.json" and vim.fn.readblob(path .. "/" .. name):find('"vite%-plus"') ~= nil
		end)
	end,
	require_cwd = true,
}

-- only in projects with a biome.json; without one, falls through to prettier
require("conform").formatters.biome = { require_cwd = true }

for _, ft in ipairs({ "javascript", "javascriptreact", "typescript", "typescriptreact", "json", "jsonc", "css" }) do
	require("conform").formatters_by_ft[ft] = { "vp_fmt", "biome", "prettierd", "prettier", stop_after_first = true }
end
