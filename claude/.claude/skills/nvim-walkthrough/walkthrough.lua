-- Loaded into a running Neovim by walkthrough.sh with dofile(). Needs nothing from the nvim config.
-- Fills the quickfix list with review stops and shows any stop's note as a hint diagnostic.

local M = {}

local ns = vim.api.nvim_create_namespace("walkthrough")
local group = vim.api.nvim_create_augroup("walkthrough", { clear = true })

-- Stops keyed by real path, so symlinked paths match the buffer's name.
local by_file = {}
local total = 0

local function real(path)
	return vim.uv.fs_realpath(path) or vim.fs.normalize(path)
end

local function apply(buf)
	local name = vim.api.nvim_buf_get_name(buf)
	local stops = name ~= "" and by_file[real(name)]
	if not stops then
		return
	end
	local count = vim.api.nvim_buf_line_count(buf)
	local diagnostics = {}
	for _, stop in ipairs(stops) do
		if not stop.note then
			goto continue
		end
		local first = math.min(stop.line, count) - 1
		local last = math.min(stop.end_line or stop.line, count) - 1
		table.insert(diagnostics, {
			lnum = first,
			end_lnum = last,
			col = 0,
			severity = vim.diagnostic.severity.HINT,
			source = "walkthrough",
			message = string.format("[%d/%d] %s", stop.index, total, stop.note),
		})
		::continue::
	end
	vim.diagnostic.set(ns, buf, diagnostics)
end

function M.clear()
	vim.diagnostic.reset(ns)
	vim.api.nvim_clear_autocmds({ group = group })
	pcall(vim.api.nvim_del_user_command, "WalkthroughClear")
	by_file = {}
	total = 0
	local qf = vim.fn.getqflist({ title = 0 })
	if qf.title:match("^Claude walkthrough") then
		vim.fn.setqflist({}, "r", { title = "", items = {} })
		vim.cmd("cclose")
	end
end

-- Rejects a stop list that can't be shown, naming the first bad stop.
local function validate(data)
	if type(data) ~= "table" or type(data.root) ~= "string" or type(data.stops) ~= "table" or #data.stops == 0 then
		error("expected { root, stops = [...] } with at least one stop", 0)
	end
	for i, stop in ipairs(data.stops) do
		local ok = type(stop.file) == "string"
			and stop.file ~= ""
			and type(stop.line) == "number"
			and stop.line >= 1
			and math.floor(stop.line) == stop.line
			and type(stop.label) == "string"
			and stop.label ~= ""
			and (stop.note == nil or (type(stop.note) == "string" and stop.note ~= ""))
			and (
				stop.end_line == nil
				or (
					type(stop.end_line) == "number"
					and stop.end_line >= stop.line
					and math.floor(stop.end_line) == stop.end_line
				)
			)
		if not ok then
			error(
				string.format(
					"stop %d needs file, a whole line >= 1, a label, and if given a non-empty note and a whole end_line >= line",
					i
				),
				0
			)
		end
	end
end

local function read(path)
	local data = vim.json.decode(table.concat(vim.fn.readfile(path), "\n"), { luanil = { object = true } })
	validate(data)
	return data
end

-- Checks the stops in the JSON file at path without loading them. Returns "ok" or "error:<message>".
function M.check(path)
	local ok, result = pcall(read, path)
	return ok and "ok" or "error:" .. tostring(result)
end

-- Loads the stops in the JSON file at path. Returns "ok:<count>" or "error:<message>".
function M.load(path)
	local ok, result = pcall(function()
		local data = read(path)
		M.clear()

		total = #data.stops
		local items = {}
		for i, stop in ipairs(data.stops) do
			local file = stop.file:sub(1, 1) == "/" and stop.file or (data.root .. "/" .. stop.file)
			stop.index = i
			local key = real(file)
			by_file[key] = by_file[key] or {}
			table.insert(by_file[key], stop)
			table.insert(items, {
				filename = file,
				lnum = stop.line,
				end_lnum = stop.end_line,
				col = 1,
				text = string.format(
					"[%d/%d] %s",
					i,
					total,
					stop.note and (stop.label .. ": " .. stop.note) or stop.label
				),
			})
		end

		vim.fn.setqflist({}, " ", { title = "Claude walkthrough: " .. (data.title or "changes"), items = items })
		for _, buf in ipairs(vim.api.nvim_list_bufs()) do
			if vim.api.nvim_buf_is_loaded(buf) then
				apply(buf)
			end
		end
		vim.api.nvim_create_autocmd("BufReadPost", {
			group = group,
			callback = function(args)
				apply(args.buf)
			end,
		})
		vim.api.nvim_create_user_command("WalkthroughClear", M.clear, { desc = "Clear the Claude walkthrough" })

		-- The stops are loaded by now; jumping to the first can still fail (e.g. from the cmdline window),
		-- and that isn't a bad stop, so don't report it as one.
		pcall(vim.cmd, "cfirst")
		pcall(vim.cmd, "copen")
		pcall(vim.cmd, "wincmd p")
		return total
	end)
	if ok then
		return "ok:" .. result
	end
	return "error:" .. tostring(result)
end

return M
