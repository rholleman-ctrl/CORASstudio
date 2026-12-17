/**
 * @fileoverview Memento-gebaseerde Undo/Redo-geschiedenis op basis van
 * geserialiseerde project-snapshots.
 */

export class HistoryManager {
  constructor(maxDepth = 50) {
    this._maxDepth = maxDepth;
    this._undoStack = [];
    this._redoStack = [];
  }

  clear() {
    this._undoStack = [];
    this._redoStack = [];
  }

  push(snapshotObj) {
    const serialized = JSON.stringify(snapshotObj);
    if (this._undoStack.length > 0 && this._undoStack[this._undoStack.length - 1] === serialized) {
      return;
    }
    this._undoStack.push(serialized);
    if (this._undoStack.length > this._maxDepth) {
      this._undoStack.shift();
    }
    this._redoStack = [];
  }

  discardLast() {
    this._undoStack.pop();
  }

  canUndo() {
    return this._undoStack.length > 0;
  }

  canRedo() {
    return this._redoStack.length > 0;
  }

  undo(currentSnapshotObj) {
    if (!this.canUndo()) return null;
    this._redoStack.push(JSON.stringify(currentSnapshotObj));
    return JSON.parse(this._undoStack.pop());
  }

  redo(currentSnapshotObj) {
    if (!this.canRedo()) return null;
    this._undoStack.push(JSON.stringify(currentSnapshotObj));
    return JSON.parse(this._redoStack.pop());
  }
}
