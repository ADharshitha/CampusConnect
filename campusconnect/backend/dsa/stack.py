"""
Stack Data Structure Implementation (LIFO - Last-In-First-Out)
==============================================================
Academic Context:
A Stack is a linear data structure following the Last-In-First-Out (LIFO) principle.
In CampusConnect, this custom Stack is utilized for:
  1. Action Undo Functionality (Action rollback stack).
  2. Navigation history tracking.
  3. Reversal operations and depth-first explorations.

Time Complexity:
  - Push:    O(1)
  - Pop:     O(1)
  - Peek:    O(1)
  - IsEmpty: O(1)
  - Size:    O(1)

Space Complexity:
  - O(N) where N is the number of elements in the stack.
"""

from typing import Any, Optional, List, Dict, Callable


class StackNode:
    """Represents a node in the linked stack implementation."""
    def __init__(self, value: Any):
        self.value = value
        self.next: Optional['StackNode'] = None


class Stack:
    """
    Singly-linked LIFO Stack with a top pointer.
    Guarantees strict O(1) time operations for push, pop, and peek.
    """

    def __init__(self):
        self._top: Optional[StackNode] = None
        self._size: int = 0

    def push(self, item: Any) -> None:
        """
        Pushes an item onto the top of the stack.
        Time Complexity: O(1)
        """
        new_node = StackNode(item)
        new_node.next = self._top
        self._top = new_node
        self._size += 1

    def pop(self) -> Any:
        """
        Removes and returns the top item from the stack.
        Raises IndexError if the stack is empty.
        Time Complexity: O(1)
        """
        if self.is_empty():
            raise IndexError("pop from empty stack")

        assert self._top is not None
        removed_value = self._top.value
        self._top = self._top.next
        self._size -= 1
        return removed_value

    def peek(self) -> Any:
        """
        Returns the top item without removing it.
        Raises IndexError if the stack is empty.
        Time Complexity: O(1)
        """
        if self.is_empty():
            raise IndexError("peek from empty stack")
        assert self._top is not None
        return self._top.value

    def is_empty(self) -> bool:
        """Returns True if the stack has no elements."""
        return self._size == 0

    def size(self) -> int:
        """Returns the number of elements in the stack."""
        return self._size

    def __len__(self) -> int:
        return self._size

    def to_list(self) -> List[Any]:
        """
        Returns a list of elements from top to bottom.
        Time Complexity: O(N)
        """
        elements = []
        curr = self._top
        while curr is not None:
            elements.append(curr.value)
            curr = curr.next
        return elements

    def clear(self) -> None:
        """Empties the stack."""
        self._top = None
        self._size = 0

    def __repr__(self) -> str:
        return f"Stack(top->bottom: {self.to_list()})"


class UndoAction:
    """
    Encapsulates an invertible action record for the Undo Manager.
    """
    def __init__(self, action_type: str, user_id: int, payload: Dict[str, Any], description: str):
        self.action_type = action_type  # e.g., 'SEND_REQUEST', 'LIKE_POST', 'CREATE_POST'
        self.user_id = user_id
        self.payload = payload
        self.description = description

    def to_dict(self) -> Dict[str, Any]:
        return {
            "action_type": self.action_type,
            "user_id": self.user_id,
            "payload": self.payload,
            "description": self.description
        }


class UndoManager:
    """
    Maintains per-user undo stacks to enable seamless undo of recent user actions.
    Uses our custom Stack to push actions and pop for rollback.
    """
    def __init__(self, max_history: int = 25):
        self._user_stacks: Dict[int, Stack] = {}
        self.max_history = max_history

    def _get_stack(self, user_id: int) -> Stack:
        if user_id not in self._user_stacks:
            self._user_stacks[user_id] = Stack()
        return self._user_stacks[user_id]

    def record_action(self, user_id: int, action_type: str, payload: Dict[str, Any], description: str) -> None:
        """Pushes an action onto the user's undo stack."""
        stack = self._get_stack(user_id)
        action = UndoAction(action_type, user_id, payload, description)
        stack.push(action)

    def can_undo(self, user_id: int) -> bool:
        """Checks if there is an action available to undo."""
        stack = self._get_stack(user_id)
        return not stack.is_empty()

    def pop_action(self, user_id: int) -> Optional[UndoAction]:
        """Pops and returns the most recent action to undo."""
        stack = self._get_stack(user_id)
        if stack.is_empty():
            return None
        return stack.pop()

    def peek_action(self, user_id: int) -> Optional[UndoAction]:
        """Peeks at the most recent undoable action."""
        stack = self._get_stack(user_id)
        if stack.is_empty():
            return None
        return stack.peek()

    def clear(self, user_id: int) -> None:
        """Clears a user's undo stack."""
        if user_id in self._user_stacks:
            self._user_stacks[user_id].clear()
