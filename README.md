# rails-grab

[react-grab](https://github.com/aidenybai/react-grab) plugin for **Rails 8**. Select any UI element and get Stimulus controllers, Turbo Frames, ERB partials, and ViewComponents — ready to paste into AI coding agents.

https://github.com/user-attachments/assets/placeholder

## Install

Add two script tags to your layout. That's it.

```erb
<%# app/views/layouts/application.html.erb %>

<% if Rails.env.development? %>
  <script src="https://unpkg.com/react-grab" crossorigin="anonymous"></script>
  <script src="https://unpkg.com/rails-grab"></script>
<% end %>
```

Enable view annotations (shows which partial rendered each element):

```ruby
# config/environments/development.rb
config.action_view.annotate_rendered_view_with_filenames = true
```

Restart your server. Press **Option** (Mac) or **Alt** (Windows/Linux) to activate.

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

Paste this into Claude Code, Cursor, or any AI agent — it knows exactly which file to edit.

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

When `annotate_rendered_view_with_filenames` is enabled, Rails injects HTML comments:

```html
<!-- BEGIN app/views/users/_user.html.erb -->
<div class="user">...</div>
<!-- END app/views/users/_user.html.erb -->
```

rails-grab walks backward through sibling and parent nodes to find the nearest `BEGIN` comment.

### Turbo Frames

Finds the nearest `<turbo-frame>` ancestor and extracts `id` and `src` attributes.

### ViewComponents

Detects components via:
- Debug comments referencing `app/components/` paths
- `data-component` attributes

## Engine Architecture

If your app uses Rails Engines with separate layouts, create a shared partial:

```erb
<%# app/views/shared/_react_grab.html.erb %>
<% if Rails.env.development? %>
  <script src="https://unpkg.com/react-grab" crossorigin="anonymous"></script>
  <script src="https://unpkg.com/rails-grab"></script>
<% end %>
```

Then render it in each engine's layout:

```erb
<%# engines/portal/app/views/layouts/portal/application.html.erb %>
<head>
  ...
  <%= render "shared/react_grab" %>
</head>
```

## Requirements

- Rails 5+ (tested with Rails 8.1)
- `config.action_view.annotate_rendered_view_with_filenames = true` for partial detection
- A browser (Chrome, Firefox, Safari, Edge)

## API

If you need programmatic access:

```js
import { detectStimulus, detectTurboFrame, detectRailsPartial, detectViewComponent, getRailsContext } from "rails-grab";

// Get all Rails context for an element
const context = getRailsContext(element);
// { displayName, primaryFilePath, stackContext, stimulus, turboFrame, partial, viewComponent }

// Or use individual detectors
const stimulus = detectStimulus(element);
// { controllers: ["dropdown"], filePaths: ["app/javascript/controllers/dropdown_controller.js"], ... }
```

## License

MIT
