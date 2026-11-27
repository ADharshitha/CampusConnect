"""
Queue Data Structure Implementation (FIFO - First-In-First-Out)
================================================================
Academic Context:
A Queue is a linear data structure following the First-In-First-Out (FIFO) principle.
In CampusConnect, this custom Queue is utilized for:
  1. Breadth-First Search (BFS) level-order traversal queue.
  2. FIFO management of pending connection requests.
  3. Ordered notification dispatch queue.

Time Complexity:
  - Enqueue: O(1) amortized
  - Dequeue: O(1)
  - Peek:    O(1)
  - IsEmpty: O(1)
  - Size:    O(1)

Space Complexity:
  - O(N) where N is the number of elements currently stored in the queue.
"""

from typing import Any, Optional, List


class QueueNode:
    """Represents a singly-linked node within the Queue."""
    def __init__(self, value: Any):
        self.value = value
        self.next: Optional['QueueNode'] = None


class Queue:
    """
    Singly-linked FIFO Queue with head (front) and tail (rear) pointers.
    Provides guaranteed O(1) time operations for both insertion and deletion.
    """

    def __init__(self):
        self._head: Optional[QueueNode] = None  # Front of queue (dequeue from here)
        self._tail: Optional[QueueNode] = None  # Rear of queue (enqueue here)
        self._size: int = 0

    def enqueue(self, item: Any) -> None:
        """
        Adds an item to the rear of the queue.
        Time Complexity: O(1)
        """
        new_node = QueueNode(item)
        if self._tail is None:
            # Queue was empty; head and tail point to new node
            self._head = new_node
            self._tail = new_node
        else:
            self._tail.next = new_node
            self._tail = new_node
        self._size += 1

    def dequeue(self) -> Any:
        """
        Removes and returns the item from the front of the queue.
        Raises IndexError if the queue is empty.
        Time Complexity: O(1)
        """
        if self.is_empty():
            raise IndexError("dequeue from empty queue")

        assert self._head is not None
        removed_value = self._head.value
        self._head = self._head.next
        if self._head is None:
            # Queue is now empty
            self._tail = None
        self._size -= 1
        return removed_value

    def peek(self) -> Any:
        """
        Returns the front item without removing it.
        Raises IndexError if the queue is empty.
        Time Complexity: O(1)
        """
        if self.is_empty():
            raise IndexError("peek from empty queue")
        assert self._head is not None
        return self._head.value

    def is_empty(self) -> bool:
        """Returns True if the queue has no elements."""
        return self._size == 0

    def size(self) -> int:
        """Returns the total number of items currently in the queue."""
        return self._size

    def __len__(self) -> int:
        return self._size

    def to_list(self) -> List[Any]:
        """Traverses the queue from front to rear and returns a Python list."""
        elements = []
        curr = self._head
        while curr is not None:
            elements.append(curr.value)
            curr = curr.next
        return elements

    def clear(self) -> None:
        """Empties the queue."""
        self._head = None
        self._tail = None
        self._size = 0

    def __repr__(self) -> str:
        return f"Queue(front->rear: {self.to_list()})"
