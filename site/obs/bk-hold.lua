--[[ BKRazy · hold keys for OBS
  OBS only tells the stream kit when a hotkey is pressed, never when it is let go. This small script does.
  Install once: OBS → Tools → Scripts → + → pick this file. Then OBS → Settings → Hotkeys → search "BK Hold".

  How it works: the control panel keeps one hidden source per hold action in the scene "BK Hotkeys", named "⚡ Face focus [hold.focus]".
  Each source whose [id] starts with "hold." gets a hotkey here. Key down shows the source, key up hides it; the control panel
  sees that and does the rest. New hold actions in the kit appear by themselves.

  Scroll wheel (Windows): while a hold key is down, one notch up shows the source [<name>.up] and one notch down [<name>.down],
  e.g. "⚡ Face focus: hype [focus.up]". OBS hotkeys cannot use the wheel, so this listens to Windows' own raw mouse input.
  It only listens while the key is held, only looks at the wheel, and never blocks or changes what your game gets. ]]
local obs = obslua
local SCENE = "BK Hotkeys"
local keys = {}          -- id → { hotkey, source name }
local settings_ref = nil
local names = {}         -- id → source name, for every trigger in the scene
local held = nil         -- the hold id whose key is down right now

local function set_visible(name, on)
  local src = obs.obs_get_source_by_name(SCENE)
  if src == nil then return end
  local item = obs.obs_scene_find_source(obs.obs_scene_from_source(src), name)
  if item ~= nil then obs.obs_sceneitem_set_visible(item, on) end
  obs.obs_source_release(src)
end

local function register(id, name)
  if keys[id] then keys[id].name = name; return end
  local label = name:gsub("^⚡%s*", ""):gsub("%s*%[[%w%._-]+%]%s*$", "")
  local hk = obs.obs_hotkey_register_frontend("bk." .. id, "BK Hold: " .. label, function(pressed)
    if pressed then held = id elseif held == id then held = nil end
    set_visible(keys[id].name, pressed)
  end)
  keys[id] = { hotkey = hk, name = name }
  if settings_ref ~= nil then                       -- the key you chose earlier
    local a = obs.obs_data_get_array(settings_ref, "key." .. id)
    obs.obs_hotkey_load(hk, a)
    obs.obs_data_array_release(a)
  end
end

-- look for hold sources; runs every few seconds because OBS loads scenes after scripts, and the kit can add more later
local function scan()
  local src = obs.obs_get_source_by_name(SCENE)
  if src == nil then return end
  local items = obs.obs_scene_enum_items(obs.obs_scene_from_source(src))
  if items ~= nil then
    for _, item in ipairs(items) do
      local name = obs.obs_source_get_name(obs.obs_sceneitem_get_source(item))
      local id = name:match("%[([%w%._-]+)%]%s*$")
      if id then names[id] = name end
      if id and id:find("^hold%.") then register(id, name) end
    end
    obs.sceneitem_list_release(items)
  end
  obs.obs_source_release(src)
end

-- ---- scroll wheel while holding (Windows only) ----
local wheel = nil
do
  local ok, ffi = pcall(require, "ffi")
  if ok and ffi.os == "Windows" and ffi.abi("64bit") then
    ok = pcall(ffi.cdef, [[
      typedef struct { uint16_t page, usage; uint32_t flags; void *hwnd; } BK_RID;
      typedef struct { uint32_t type, size; void *device; uintptr_t wparam;
                       uint16_t flags, pad, buttonFlags, buttonData; uint32_t rawButtons; int32_t x, y; uint32_t extra; } BK_RAWMOUSE;
      typedef struct { void *hwnd; uint32_t message; uintptr_t wParam; intptr_t lParam; uint32_t time; int32_t x, y; uint32_t priv; } BK_MSG;
      void *CreateWindowExA(uint32_t, const char *, const char *, uint32_t, int, int, int, int, void *, void *, void *, void *);
      int DestroyWindow(void *);
      int RegisterRawInputDevices(const BK_RID *, uint32_t, uint32_t);
      uint32_t GetRawInputData(void *, uint32_t, void *, uint32_t *, uint32_t);
      int PeekMessageA(BK_MSG *, void *, uint32_t, uint32_t, uint32_t);
    ]])
    local got, user32 = pcall(ffi.load, "user32")
    if ok and got then
      local WM_INPUT, HWND_MESSAGE = 0x00FF, ffi.cast("void *", -3)
      local dev, msg, raw, size = ffi.new("BK_RID[1]"), ffi.new("BK_MSG[1]"), ffi.new("BK_RAWMOUSE[1]"), ffi.new("uint32_t[1]")
      local hwnd, sum = nil, 0
      local function listen(flags, target)
        dev[0].page, dev[0].usage, dev[0].flags, dev[0].hwnd = 1, 2, flags, target     -- generic desktop, mouse
        return user32.RegisterRawInputDevices(dev, 1, ffi.sizeof("BK_RID")) ~= 0
      end
      wheel = {
        open = function()
          sum = 0
          hwnd = user32.CreateWindowExA(0, "STATIC", nil, 0, 0, 0, 0, 0, HWND_MESSAGE, nil, nil, nil)     -- invisible, only receives messages
          if hwnd ~= nil then listen(0x100, hwnd) end                                  -- also while the game has focus
        end,
        close = function()
          listen(0x1, nil)
          if hwnd ~= nil then user32.DestroyWindow(hwnd); hwnd = nil end
        end,
        stop = function() if hwnd ~= nil then listen(0x1, nil) end end,
        -- whole notches since the last call: up is positive
        read = function()
          if hwnd == nil then return 0 end
          while user32.PeekMessageA(msg, hwnd, WM_INPUT, WM_INPUT, 1) ~= 0 do
            size[0] = ffi.sizeof("BK_RAWMOUSE")
            local n = user32.GetRawInputData(ffi.cast("void *", msg[0].lParam), 0x10000003, raw, size, 24)
            if n == ffi.sizeof("BK_RAWMOUSE") and raw[0].type == 0 and bit.band(raw[0].buttonFlags, 0x0400) ~= 0 then
              local d = raw[0].buttonData; sum = sum + (d >= 0x8000 and d - 0x10000 or d)
            end
          end
          local notches = sum >= 120 and math.floor(sum / 120) or sum <= -120 and math.ceil(sum / 120) or 0
          sum = sum - notches * 120
          return notches
        end,
      }
    end
  end
end

-- runs once per video frame, always on the same thread (a Windows message queue belongs to one thread)
local listening = nil
function script_tick(seconds)
  if wheel == nil or held == listening then
    if listening == nil then return end
  else
    if listening ~= nil then wheel.close() end
    listening = held
    if listening == nil then return end
    wheel.open()
  end
  local n = wheel.read()
  if n ~= 0 then
    local name = names[listening:gsub("^hold%.", "") .. (n > 0 and ".up" or ".down")]
    if name then set_visible(name, true) end                -- the control panel hides it again
  end
end

function script_description()
  return "<b>BKRazy hold keys</b><br>Lets a key work only while you hold it, for example Face focus. On Windows it also reads the scroll wheel while you hold.<br><br>"
    .. "Set the key in <b>Settings → Hotkeys</b>, search for <b>BK Hold</b>. The BKRazy control panel must be open and linked to OBS."
end

function script_load(settings)
  settings_ref = settings
  -- keys known from last time are registered at once, so OBS never drops your binding
  for id, name in obs.obs_data_get_string(settings, "known"):gmatch("([^\t\n]+)\t([^\n]+)") do register(id, name) end
  scan()
  obs.timer_add(scan, 3000)
end

function script_save(settings)
  local known = ""
  for id, k in pairs(keys) do
    known = known .. id .. "\t" .. k.name .. "\n"
    local a = obs.obs_hotkey_save(k.hotkey)
    obs.obs_data_set_array(settings, "key." .. id, a)
    obs.obs_data_array_release(a)
  end
  obs.obs_data_set_string(settings, "known", known)
end

function script_unload() settings_ref = nil; held = nil; if wheel ~= nil then wheel.stop() end end
