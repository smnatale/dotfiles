-- Inline vim.ui.select: a small float under the cursor (code actions etc.)
vim.ui.select = function(items, opts, on_choice)
	opts = opts or {}
	local format = opts.format_item or tostring
	local lines, width = {}, vim.fn.strdisplaywidth(opts.prompt or "")
	for i, item in ipairs(items) do
		lines[i] = format(item)
		width = math.max(width, vim.fn.strdisplaywidth(lines[i]))
	end

	local buf = vim.api.nvim_create_buf(false, true)
	vim.api.nvim_buf_set_lines(buf, 0, -1, false, lines)
	vim.bo[buf].modifiable = false
	local win = vim.api.nvim_open_win(buf, true, {
		relative = "cursor",
		row = 1,
		col = 0,
		width = math.max(width, 1),
		height = math.max(math.min(#lines, 10), 1),
		style = "minimal",
		border = "rounded",
		title = opts.prompt,
		title_pos = opts.prompt and "left" or nil,
	})
	vim.wo[win].cursorline = true

	local done = false
	local function finish(idx)
		if done then
			return
		end
		done = true
		pcall(vim.api.nvim_win_close, win, true)
		on_choice(idx and items[idx], idx)
	end

	local function map(lhs, fn)
		vim.keymap.set("n", lhs, fn, { buffer = buf, nowait = true })
	end
	map("<CR>", function()
		finish(vim.api.nvim_win_get_cursor(win)[1])
	end)
	map("q", function()
		finish(nil)
	end)
	map("<Esc>", function()
		finish(nil)
	end)
	for i = 1, math.min(#items, 9) do
		map(tostring(i), function()
			finish(i)
		end)
	end
	vim.api.nvim_create_autocmd("WinLeave", {
		buffer = buf,
		once = true,
		callback = function()
			vim.schedule(function()
				finish(nil)
			end)
		end,
	})
end
