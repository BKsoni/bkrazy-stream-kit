--[[ BKRazy · hold keys for OBS
  OBS only tells the stream kit when a hotkey is pressed, never when it is let go. This small script does.
  Install once: OBS → Tools → Scripts → + → pick this file. Then OBS → Settings → Hotkeys → search "BK Hold".

  How it works: the control panel keeps one hidden source per hold action in the scene "BK Hotkeys", named "⚡ Face focus [hold.focus]".
  Each source whose [id] starts with "hold." gets a hotkey here. Key down shows the source, key up hides it; the control panel
  sees that and does the rest. New hold actions in the kit appear by themselves, this file does not need updating. ]]
local obs = obslua
local SCENE = "BK Hotkeys"
local keys = {}          -- id → { hotkey, source name }
local settings_ref = nil

local function set_visible(id, on)
  local k = keys[id]
  local src = obs.obs_get_source_by_name(SCENE)
  if not k or src == nil then return end
  local item = obs.obs_scene_find_source(obs.obs_scene_from_source(src), k.name)
  if item ~= nil then obs.obs_sceneitem_set_visible(item, on) end
  obs.obs_source_release(src)
end

local function register(id, name)
  if keys[id] then keys[id].name = name; return end
  local label = name:gsub("^⚡%s*", ""):gsub("%s*%[[%w%._-]+%]%s*$", "")
  local hk = obs.obs_hotkey_register_frontend("bk." .. id, "BK Hold: " .. label, function(pressed) set_visible(id, pressed) end)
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
      local id = name:match("%[(hold%.[%w%._-]+)%]%s*$")
      if id then register(id, name) end
    end
    obs.sceneitem_list_release(items)
  end
  obs.obs_source_release(src)
end

function script_description()
  return "<b>BKRazy hold keys</b><br>Lets a key work only while you hold it, for example Face focus.<br><br>"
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

function script_unload() settings_ref = nil end
