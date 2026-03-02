# rails-grab

A [react-grab](https://github.com/aidenybai/react-grab) plugin for **Rails 8**.

Select any UI element in your browser and get Stimulus controllers, Turbo Frames, ERB partials, and ViewComponents — ready to paste into AI coding agents like Claude Code, Cursor, or Copilot.

Built on top of [react-grab](https://github.com/aidenybai/react-grab)'s plugin system. react-grab handles the browser overlay and element selection. rails-grab extends it with Rails-specific detection.

## Quick Setup

Open your Rails project in your terminal and give this prompt to your AI coding agent:

```
Enable react-grab for this Rails app:

1. In config/environments/development.rb, make sure
   config.action_view.annotate_rendered_view_with_filenames = true

2. Find all layout files (app/views/layouts/ and engines/*/app/views/layouts/)
   and add these script tags inside <head>, before </head>:

   <% if Rails.env.development? %>
     <script src="https://unpkg.com/react-grab/dist/index.global.js" crossorigin="anonymous"></script>
     <script src="https://cdn.jsdelivr.net/gh/guild-42/rails-grab@main/dist/index.global.js"></script>
   <% end %>
```

That's it. Restart your server, hover over any element and press **⌘C** (Mac) or **Ctrl+C** (Windows/Linux) to copy.

## Manual Setup

### 1. Enable view annotations

This lets rails-grab detect which partial or template rendered each element.

```ruby
# config/environments/development.rb
config.action_view.annotate_rendered_view_with_filenames = true
```

### 2. Add script tags to your layout

```erb
<%# app/views/layouts/application.html.erb %>
<head>
  ...
  <% if Rails.env.development? %>
    <script src="https://unpkg.com/react-grab/dist/index.global.js" crossorigin="anonymous"></script>
    <script src="https://cdn.jsdelivr.net/gh/guild-42/rails-grab@main/dist/index.global.js"></script>
  <% end %>
</head>
```

### 3. Restart and activate

Restart your Rails server. Hover over any element and press **⌘C** (Mac) or **Ctrl+C** (Windows/Linux) to copy context.

## What You Get

Hover over any element and rails-grab shows you:

| Detected | Example label |
|---|---|
| Stimulus controller | `dropdown_controller` |
| ERB partial | `_user.html.erb` |
| Turbo Frame | `turbo-frame#messages` |
| ViewComponent | `ButtonComponent` |

Click to copy — the clipboard gets HTML + Rails context:

```
<div data-controller="dropdown" class="relative">
  <button data-action="click->dropdown#toggle">Open</button>
  <div data-dropdown-target="content" class="hidden">...</div>
</div>
  in dropdown (at app/javascript/controllers/dropdown_controller.js)
  in _dropdown.html.erb (at app/views/shared/_dropdown.html.erb)
```

Paste this into Claude Code, Cursor, or any AI coding agent — it knows exactly which file to edit.

## How Detection Works

### Stimulus Controllers

Walks up the DOM tree to find `data-controller`. Converts the controller name to a file path using Rails conventions:

| `data-controller` | File path |
|---|---|
| `dropdown` | `app/javascript/controllers/dropdown_controller.js` |
| `users--search` | `app/javascript/controllers/users/search_controller.js` |
| `admin--modal` | `app/javascript/controllers/admin/modal_controller.js` |

Also extracts `data-action`, `data-*-target`, and `data-*-*-value` attributes.

### ERB Partials & Templates

Requires `config.action_view.annotate_rendered_view_with_filenames = true`.

When enabled, Rails injects HTML comments around every rendered partial and template:

```html
<!-- BEGIN app/views/users/_user.html.erb -->
<div class="user">...</div>
<!-- END app/views/users/_user.html.erb -->
```

rails-grab walks backward through sibling and parent nodes to find the nearest `BEGIN` comment and extracts the file path.

### Turbo Frames

Finds the nearest `<turbo-frame>` ancestor and extracts `id` and `src` attributes.

### ViewComponents

Detects components via:
- Debug comments referencing `app/components/` paths
- `data-component` attributes

## Rails Engine Architecture

If your app uses Rails Engines with separate layouts, create a shared partial:

```erb
<%# app/views/shared/_react_grab.html.erb %>
<% if Rails.env.development? %>
  <script src="https://unpkg.com/react-grab/dist/index.global.js" crossorigin="anonymous"></script>
  <script src="https://cdn.jsdelivr.net/gh/guild-42/rails-grab@main/dist/index.global.js"></script>
<% end %>
```

Then render it in each engine's layout:

```erb
<head>
  ...
  <%= render "shared/react_grab" %>
</head>
```

## Requirements

- **Rails 8+**
- **`annotate_rendered_view_with_filenames = true`** for partial/template detection
- **[react-grab](https://github.com/aidenybai/react-grab)** loaded before rails-grab (included in script tag examples above)

## API

For programmatic access:

```js
import {
  getRailsContext,
  detectStimulus,
  detectTurboFrame,
  detectRailsPartial,
  detectViewComponent,
} from "rails-grab";

const context = getRailsContext(element);
// { displayName, primaryFilePath, stackContext, stimulus, turboFrame, partial, viewComponent }
```

## License

MIT
