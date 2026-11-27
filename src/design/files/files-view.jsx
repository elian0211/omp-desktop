/* ═════════════════════════════════════════════════════════════════════
   files/files-view.jsx — the Explorer fold's project file tree
   (docs/plans/2026-11-21-project-dock-layout/). Selecting a file goes
   through `onOpen`; app-live wires that to the tool dock's File preview
   (`handlePreviewFile`). The stage FilesPanel (comment detail) stays a
   separate handoff from the preview header.

   Props: { ui, onOpen, onReference, onReveal }
     ui    — useFileComments (app/use-file-comments.jsx); the same object
             the stage FilesPanel gets, so selection and marks stay shared
     onOpen— path → open that file (File dock preview in app-live)
     onReference — path → appends `@path` to the tab's composer draft
                   (the tree's right-click menu)
     onReveal    — path → reveal the file in the OS file manager
   ═════════════════════════════════════════════════════════════════════ */
const { Icon: _FV_Icon, GitFileTree: _FV_Tree, FilesMenu: _FV_Menu, ListMenu: _FV_ListMenu } = window;

function FilesView({ ui, onOpen, onReference, onReveal, showFilter = true }) {
  // A file row's right-click menu ({x, y, path, deleted}); opened from the
  // tree, closed by click-away, Escape, a scroll or a resize. The 变更 tab
  // has its own right-click menu ({x, y}, ListMenu: expand/collapse, one
  // kind only). Hooks stay above the no-folder early return.
  const [menu, setMenu] = React.useState(null);
  const closeMenu = React.useCallback(() => setMenu(null), []);
  const [tabMenu, setTabMenu] = React.useState(null);
  const closeTabMenu = React.useCallback(() => setTabMenu(null), []);
  if (!ui.hasFolder) {
    return (
      <div className="side-view-empty">
        <_FV_Icon name="folder" size={18} />
        <p>{OMP_TR("No project folder")}</p>
        <p className="side-view-empty-sub">{OMP_TR("This tab was opened without a folder.")}</p>
      </div>
    );
  }
  const repo = ui.scope === "repo" && !!ui.repoRoot;
  const tree = repo ? ui.repoTree : ui.tree;
  const changedCount = repo ? (ui.repoTree?.changed ?? 0) : ui.changedCount;
  const activeTab = ui.view.changedOnly ? "changes" : repo ? "repo" : "project";
  // The 变更 tab's right-click menu: expansion of the changed directories
  // and the one-kind filter (the picked kind carries a check; picking it
  // again clears it).
  const tabMenuItems = [
    { key: "expand", icon: "plus", label: OMP_TR("Expand all"),
      title: OMP_TR("open every changed directory"), onClick: ui.expandChanged },
    { key: "collapse", icon: "minus", label: OMP_TR("Collapse all"),
      title: OMP_TR("fold every changed directory"), onClick: ui.collapseChanged },
    { key: "sep-added", sep: true },
    { key: "added", icon: "diff2", label: OMP_TR("Added only"),
      title: OMP_TR("show the added files only"), active: ui.kind === "Added",
      onClick: () => ui.setKind("Added") },
    { key: "modified", icon: "edit", label: OMP_TR("Modified only"),
      title: OMP_TR("show the modified files only"), active: ui.kind === "Modified",
      onClick: () => ui.setKind("Modified") },
    { key: "deleted", icon: "trash", label: OMP_TR("Deleted only"),
      title: OMP_TR("show the deleted files only"), active: ui.kind === "Deleted",
      onClick: () => ui.setKind("Deleted") },
  ];
  return (
    <div className="files-view">
      <_FV_Tree
        headless
        root={tree} error={ui.treeError} truncated={repo ? false : ui.truncated}
        expanded={ui.expanded} onToggle={ui.toggleDir}
        selected={ui.view.selected}
        onSelect={repo && ui.repoRoot ? p => onOpen(`${ui.repoRoot}/${p}`) : onOpen}
        changedOnly={ui.view.changedOnly && !ui.searchMode}
        filter={ui.view.filter} onFilter={ui.setFilter}
        changedCount={changedCount}
        badges={repo ? null : ui.counts.byPath}
        searched={ui.searchMode}
        filterOpen={showFilter}
        emptyText={ui.searchMode && !ui.view.filter.trim()
          ? OMP_TR("Type to search the folder.") : undefined}
        onFileContext={(node, e) => setMenu({
          x: e.clientX, y: e.clientY,
          path: repo && ui.repoRoot ? `${ui.repoRoot}/${node.path}` : node.path,
          deleted: node.status === "Deleted",
        })}
      />
      {/* 项目 / 仓库 / 变更: the folder-cut tree, the whole repository
          tree, and the changed-files filter; 变更 keeps the folder scope
          (the read paths are folder-relative). The tabs fill the foot's
          width (layout/activity.css `.fv-tabs`). */}
      <div className="fv-foot">
        <div className="fv-tabs" role="tablist" aria-label={OMP_TR("file filter")}>
          {[
            { id: "project", label: OMP_TR("project files") },
            // No repository in or under this folder: no repository tree.
            ...(ui.repoRoot ? [{ id: "repo", label: OMP_TR("repository files") }] : []),
            { id: "changes", label: <><_FV_Icon name="diff2" size={11} /> {changedCount} {OMP_TR("changed files")}</> },
          ].map(tab => (
            <button type="button" key={tab.id} role="tab" aria-selected={activeTab === tab.id}
              className={`fv-tab${activeTab === tab.id ? " on" : ""}`}
              onClick={() => (tab.id === "changes" ? ui.setChangedOnly(true)
                : (ui.setChangedOnly(false), ui.setScope(tab.id)))}
              onContextMenu={tab.id === "changes" ? (e) => {
                e.preventDefault();
                const r = e.currentTarget.getBoundingClientRect();
                // The menu's bottom edge sits on the button's top edge.
                setTabMenu({ x: r.left, y: r.top });
              } : undefined}>
              {tab.label}
            </button>
          ))}
        </div>
        {ui.counts.files > 0 && !repo && !ui.searchMode && (
          <button type="button" className={`btn ghost gitb-toggle gitb-commented ${ui.commentedOnly ? "on" : ""}`}
            onClick={() => ui.setCommentedOnly(!ui.commentedOnly)} aria-pressed={ui.commentedOnly}
            title={ui.commentedOnly ? OMP_TR("show every file") : OMP_TR("show commented files only")}>
            <_FV_Icon name="edit" size={11} /> {ui.counts.files} {OMP_TR("commented")}
          </button>
        )}
      </div>
      {menu && <_FV_Menu menu={menu} close={closeMenu} onReference={onReference} onReveal={onReveal} />}
      {tabMenu && <_FV_ListMenu menu={tabMenu} close={closeTabMenu} items={tabMenuItems} above
        label={OMP_TR("changes view actions")} />}
    </div>
  );
}

window.FilesView = FilesView;
