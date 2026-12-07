-- must load before the first vim.pack.add: with a lockfile, every missing plugin is installed on that first call
local hooks = {
	fff = function()
		require("fff.download").download_or_build_binary()
	end,
	["nvim-treesitter"] = function()
		vim.cmd("TSUpdate")
	end,
}

vim.api.nvim_create_autocmd("PackChanged", {
	desc = "Build steps after plugin install/update",
	group = vim.api.nvim_create_augroup("pack_hooks", { clear = true }),
	callback = function(ev)
		local name, kind = ev.data.spec.name, ev.data.kind
		local hook = hooks[name]
		if not hook or (kind ~= "install" and kind ~= "update") then
			return
		end
		if not ev.data.active then
			vim.cmd.packadd(name)
		end
		hook()
	end,
})
