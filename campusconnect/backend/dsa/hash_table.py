"""
Custom Hash Table Implementation with Separate Chaining & Dynamic Rehashing
===========================================================================
Academic Context:
A Hash Table maps keys to values using a mathematical hash function.
In CampusConnect, this custom Hash Table is utilized for:
  1. O(1) average-time username to user record resolution.
  2. O(1) user ID lookup and session token storage.
  3. Deduplication and rapid identity checks.

Collision Resolution:
  - Separate Chaining with singly-linked Entry chains.
  - Automatic dynamic resizing & rehashing when load factor >= 0.75.

Time Complexity:
  - Put (Insert/Update): O(1) average, O(N) worst-case (all keys collide)
  - Get (Lookup):        O(1) average, O(N) worst-case
  - Remove (Delete):     O(1) average, O(N) worst-case
  - Contains:            O(1) average, O(N) worst-case

Space Complexity:
  - O(N + M) where N is number of key-value pairs and M is the bucket capacity.
"""

from typing import Any, Optional, List, Tuple


class HashEntry:
    """Represents a key-value node in a separate-chaining bucket."""
    def __init__(self, key: Any, value: Any):
        self.key = key
        self.value = value
        self.next: Optional['HashEntry'] = None


class CustomHashTable:
    """
    Academic-grade Hash Table featuring:
      - Custom polynomial rolling hash for strings and general hash for other objects.
      - Separate chaining collision resolution.
      - Dynamic array doubling and full re-hashing when load factor >= 0.75.
    """

    INITIAL_CAPACITY = 16
    LOAD_FACTOR_THRESHOLD = 0.75
    POLYNOMIAL_BASE = 31

    def __init__(self, capacity: int = INITIAL_CAPACITY):
        self._capacity = max(capacity, 4)
        self._buckets: List[Optional[HashEntry]] = [None] * self._capacity
        self._size: int = 0
        self._collisions_count: int = 0

    def _hash(self, key: Any) -> int:
        """
        Computes bucket index using polynomial rolling hash for strings.
        h(s) = sum(ord(c) * 31^i) % capacity
        """
        if isinstance(key, str):
            hash_val = 0
            for char in key:
                hash_val = (hash_val * self.POLYNOMIAL_BASE + ord(char)) & 0xFFFFFFFF
            return hash_val % self._capacity
        elif isinstance(key, int):
            # Knuth's multiplicative hash
            return (key * 2654435761 & 0xFFFFFFFF) % self._capacity
        else:
            return abs(hash(key)) % self._capacity

    def put(self, key: Any, value: Any) -> None:
        """
        Inserts or updates the value associated with key.
        Triggers rehashing if load factor exceeds threshold.
        Time: O(1) average.
        """
        if (self._size + 1) / self._capacity >= self.LOAD_FACTOR_THRESHOLD:
            self._rehash(self._capacity * 2)

        index = self._hash(key)
        head = self._buckets[index]

        if head is None:
            self._buckets[index] = HashEntry(key, value)
            self._size += 1
            return

        # Traverse chain to check if key already exists
        curr: Optional[HashEntry] = head
        prev: Optional[HashEntry] = None
        while curr is not None:
            if curr.key == key:
                # Key already present; update value in-place
                curr.value = value
                return
            prev = curr
            curr = curr.next

        # Key not in chain; append to end
        self._collisions_count += 1
        assert prev is not None
        prev.next = HashEntry(key, value)
        self._size += 1

    def get(self, key: Any, default: Any = None) -> Any:
        """
        Retrieves the value mapped to key, or returns default if not found.
        Time: O(1) average.
        """
        index = self._hash(key)
        curr = self._buckets[index]
        while curr is not None:
            if curr.key == key:
                return curr.value
            curr = curr.next
        return default

    def contains(self, key: Any) -> bool:
        """Returns True if key is in the hash table."""
        index = self._hash(key)
        curr = self._buckets[index]
        while curr is not None:
            if curr.key == key:
                return True
            curr = curr.next
        return False

    def remove(self, key: Any) -> bool:
        """
        Removes the key-value pair. Returns True if removed, False if not found.
        Time: O(1) average.
        """
        index = self._hash(key)
        curr = self._buckets[index]
        prev: Optional[HashEntry] = None

        while curr is not None:
            if curr.key == key:
                if prev is None:
                    self._buckets[index] = curr.next
                else:
                    prev.next = curr.next
                self._size -= 1
                return True
            prev = curr
            curr = curr.next

        return False

    def _rehash(self, new_capacity: int) -> None:
        """
        Resizes the bucket array and re-indexes all existing keys.
        Time: O(N) where N is current number of elements.
        """
        old_buckets = self._buckets
        self._capacity = new_capacity
        self._buckets = [None] * new_capacity
        self._size = 0
        self._collisions_count = 0

        for head in old_buckets:
            curr = head
            while curr is not None:
                self.put(curr.key, curr.value)
                curr = curr.next

    def size(self) -> int:
        return self._size

    def __len__(self) -> int:
        return self._size

    def __contains__(self, key: Any) -> bool:
        return self.contains(key)

    def __getitem__(self, key: Any) -> Any:
        val = self.get(key)
        if val is None and not self.contains(key):
            raise KeyError(f"Key not found: {key}")
        return val

    def __setitem__(self, key: Any, value: Any) -> None:
        self.put(key, value)

    def keys(self) -> List[Any]:
        """Returns all keys in the hash table."""
        all_keys = []
        for head in self._buckets:
            curr = head
            while curr is not None:
                all_keys.append(curr.key)
                curr = curr.next
        return all_keys

    def values(self) -> List[Any]:
        """Returns all values in the hash table."""
        all_vals = []
        for head in self._buckets:
            curr = head
            while curr is not None:
                all_vals.append(curr.value)
                curr = curr.next
        return all_vals

    def items(self) -> List[Tuple[Any, Any]]:
        """Returns all (key, value) tuples."""
        all_items = []
        for head in self._buckets:
            curr = head
            while curr is not None:
                all_items.append((curr.key, curr.value))
                curr = curr.next
        return all_items

    def get_stats(self) -> dict:
        """Returns metrics for DSA telemetry & inspect mode."""
        bucket_sizes = []
        for head in self._buckets:
            count = 0
            curr = head
            while curr is not None:
                count += 1
                curr = curr.next
            bucket_sizes.append(count)

        max_chain = max(bucket_sizes) if bucket_sizes else 0
        used_buckets = sum(1 for b in bucket_sizes if b > 0)

        return {
            "capacity": self._capacity,
            "size": self._size,
            "load_factor": round(self._size / self._capacity, 3),
            "collisions_count": self._collisions_count,
            "max_chain_length": max_chain,
            "used_buckets": used_buckets,
            "bucket_utilization_percent": round((used_buckets / self._capacity) * 100, 1) if self._capacity else 0
        }

    def __repr__(self) -> str:
        return f"CustomHashTable(size={self._size}, capacity={self._capacity}, load_factor={self._size/self._capacity:.2f})"
