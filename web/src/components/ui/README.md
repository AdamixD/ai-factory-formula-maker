# UI catalogue

Managed by ai-factory-core (FR-20, ADR-0031, ADR-0036). The files in this directory,
in `src/components/blocks/` and in `src/styles/` are owned by core and checked against
`.factory/ui.lock.json` by `npm run lint` and by product CI:
never edit, add or remove them here. Build screens from the blocks first, then by
composing these components with the organisation tokens; follow the UX standard
`.factory/design/UX.md`. A block, component or token the catalogue lacks is requested
from ai-factory-core, never written in the product.

## Blocks

| Block | Import from | Use for |
|---|---|---|
| App shell | `@/components/blocks/app-shell` | Application frame (variant inset): sidebar with navigation groups and counters, workspace switcher and account menu (optional: left out by an application without users), header with breadcrumbs, actions and the mode switch; AppProviders mounts the theme, locale, motion, tooltips and toasts once. |
| Page layout | `@/components/blocks/page` | PageContainer, PageHeader (the page's h1, description, actions) and PageSection (title and description left, content right) for every screen. |
| Page states | `@/components/blocks/states` | EmptyState, NoResults, LoadingState, ErrorState with retry, NotFound, RoutePending, RouteError and StateTransition (cross-fade between states and content). |
| Confirm dialog | `@/components/blocks/confirm-dialog` | ConfirmDialog for irreversible or important actions: a question with the verb and the count, the consequences, a confirm button that repeats the verb, pending state. |
| Navigation | `@/components/blocks/navigation` | Router adapters: typed Link, useUrlState and routeSearch (page state in the URL), useRouteParams, useCrumbs, useLeaveGuard; features never import the router. |
| Locale | `@/components/blocks/i18n` | LocaleProvider (en, pl), useMessages (the blocks' texts) and useFormat (numbers, currency, percentages and dates with Intl for the locale). |
| Data table | `@/components/blocks/data-table` | DataTable for lists of records: client or server mode, search, faceted filters, sorting, pagination and page size in the URL (tableSearch), column view options, row selection with a bulk action bar, column helpers for numbers, dates, status and row actions; a short mode for up to 25 rows of one parent record with local sorting and a selection of at most N rows for one navigating action. |
| Form page | `@/components/blocks/form-page` | FormPage and SettingsPage on react-hook-form with Zod: error summary with links and focus, inline errors, pending submit, API errors on fields, unsaved-changes guard; FormPageLoading (skeleton sections and footer while the data loads); FormSection and the fields FormInput, FormTextarea, FormSelect, FormCheckbox, FormSwitch, FormRadioGroup. |

## Components

| Component | Import from | Use for |
|---|---|---|
| Alert | `@/components/ui/alert` | Inline message inside the page (variants: default, destructive) with an icon, a title and a description; for page states use the states block. |
| Alert Dialog | `@/components/ui/alert-dialog` | Modal confirmation of an irreversible or important action (title, description, cancel and confirm actions); opens and closes with the motion spring; for confirmations use the confirm-dialog block. |
| Avatar | `@/components/ui/avatar` | A person's picture with initials as the fallback (sizes default, sm, lg; group and badge). |
| Badge | `@/components/ui/badge` | Short status or category label (variants: default, secondary, destructive, outline, ghost, link). |
| Breadcrumb | `@/components/ui/breadcrumb` | Trail of links to the current page; the app-shell block builds it from the routes. |
| Button | `@/components/ui/button` | Action button (variants: default, outline, secondary, ghost, destructive, link; sizes xs to lg and icon sizes); use it for every clickable action. |
| Card | `@/components/ui/card` | Surface that groups related content: Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter. |
| Checkbox | `@/components/ui/checkbox` | Checkbox for a yes or no choice; pair it with Label or FieldLabel. |
| Collapsible | `@/components/ui/collapsible` | A section that shows and hides its content (trigger and panel). |
| Dialog | `@/components/ui/dialog` | Modal dialog for a focused task or confirmation: Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose; opens and closes with the motion spring. |
| Dropdown menu | `@/components/ui/dropdown-menu` | Menu of actions opened from a trigger, for example row actions: DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem (variant destructive), DropdownMenuSeparator, checkbox and radio items, submenus. |
| Empty | `@/components/ui/empty` | Empty state layout: media, title, description and actions; for page states use the states block. |
| Field | `@/components/ui/field` | Form field layout with label, description and error: FieldGroup, Field (data-invalid), FieldLabel, FieldDescription, FieldError, FieldSet, FieldLegend; use it for every form control. |
| Input | `@/components/ui/input` | Single-line text input; put it inside Field with FieldLabel. |
| Input Group | `@/components/ui/input-group` | Input or textarea with addons (icon, text, button, keyboard hint) at its start or end, such as a search field. |
| Kbd | `@/components/ui/kbd` | A keyboard key or shortcut shown in text (Kbd, KbdGroup). |
| Label | `@/components/ui/label` | Text label for a form control (Field uses FieldLabel). |
| Labels | `@/components/ui/labels` | UiLabelsProvider and useUiLabels: the accessible names catalogue components use (sidebar, mode toggle, toast close) in the product's language; AppProviders fills them, product code does not use it. |
| Mode toggle | `@/components/ui/mode-toggle` | Icon button that switches between light and dark mode for the session; needs ThemeProvider. |
| Motion | `@/components/ui/motion` | MotionProvider (lazy-strict motion features, reduced motion from the user's setting) and the open state that keeps popups mounted while they animate out; used by catalogue components and blocks, not by product code. |
| Pagination | `@/components/ui/pagination` | Page links with previous and next; the data-table block has its own pagination. |
| Popover | `@/components/ui/popover` | Floating panel anchored to a trigger, for small forms or details (title, description). |
| Radio Group | `@/components/ui/radio-group` | One choice out of a few visible options (RadioGroup, RadioGroupItem); use Select for many options. |
| Scroll Area | `@/components/ui/scroll-area` | Scrollable region with the organisation's scrollbars. |
| Select | `@/components/ui/select` | Choice from a list of options: Select (items), SelectTrigger, SelectValue, SelectContent, SelectItem, SelectGroup, SelectLabel, SelectSeparator. |
| Separator | `@/components/ui/separator` | Horizontal or vertical divider line. |
| Sheet | `@/components/ui/sheet` | Panel that slides in from a side of the screen (details, filters, navigation on narrow screens); opens with the motion spring. |
| Sidebar | `@/components/ui/sidebar` | Application sidebar (provider, groups, menu with badges, header, footer, collapsible to icons, a sheet on narrow screens); the app-shell block composes it. |
| Skeleton | `@/components/ui/skeleton` | Loading placeholder with the shape of the content that is coming. |
| Spinner | `@/components/ui/spinner` | Indeterminate progress indicator for a pending action (status role with a label). |
| Switch | `@/components/ui/switch` | On/off setting that takes effect at once or with the form (sizes default, sm). |
| Table | `@/components/ui/table` | Data table markup: Table, TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell, TableCaption; numeric columns right-aligned with tabular-nums. |
| Tabs | `@/components/ui/tabs` | Switches between views of the same object (variants default, line; horizontal or vertical). |
| Textarea | `@/components/ui/textarea` | Multi-line text input; put it inside Field with FieldLabel. |
| Theme provider | `@/components/ui/theme-provider` | Colour mode of the organisation theme (light, dark, system), kept for the session: ThemeProvider at the app root, useTheme in components. |
| Toast | `@/components/ui/toast` | Short, non-blocking notification: Toaster at the app root, toast.add({ title, description, type }) to show one. |
| Toggle | `@/components/ui/toggle` | Two-state button that stays pressed (variants default, outline; sizes sm to lg). |
| Toggle Group | `@/components/ui/toggle-group` | A row of toggles with one or several pressed (variants default, outline), such as a view switch. |
| Tooltip | `@/components/ui/tooltip` | Hint shown on hover or focus: TooltipProvider at the app root, Tooltip, TooltipTrigger, TooltipContent; never the only carrier of information. |
