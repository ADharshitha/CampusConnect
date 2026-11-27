"""
Breadth-First Search (BFS) Implementation for Social Network Traversal
======================================================================
Academic Context:
Breadth-First Search (BFS) is a fundamental graph traversal algorithm that explores
vertices level-by-level using a FIFO queue.

In CampusConnect, BFS is used to:
  1. Find the shortest connection path between two students.
  2. Determine degrees of separation (1st degree, 2nd degree, 3rd degree, 3+ degree).
  3. Power the visual "Connection Path Finder" interactive tool.
  4. Generate detailed step-by-step traversal traces for academic demonstration.

Algorithm Highlights:
  - Uses our custom Queue data structure (backend.dsa.queue.Queue) for FIFO vertex tracking.
  - Maintains a 'visited' set to avoid infinite cycles.
  - Maintains a 'parent' dictionary for O(V) backtrack reconstruction of the optimal path.

Time Complexity:
  - O(V + E) where V is total users and E is total connections.
  - Each vertex is enqueued at most once, and each edge is examined twice.

Space Complexity:
  - O(V) for the queue, visited set, and parent reconstruction map.
"""

from typing import List, Optional, Dict, Any, Tuple
from .queue import Queue
from .graph import Graph


class BFSResult:
    """Encapsulates the complete result of a BFS shortest path exploration."""
    def __init__(self, start_id: int, target_id: int, path: Optional[List[int]], distance: int, steps_log: List[Dict[str, Any]]):
        self.start_id = start_id
        self.target_id = target_id
        self.path = path  # None if disconnected
        self.distance = distance  # -1 if no path
        self.degree_label = self._compute_degree_label(distance)
        self.steps_log = steps_log

    @staticmethod
    def _compute_degree_label(distance: int) -> str:
        if distance == 0:
            return "Self"
        elif distance == 1:
            return "1st Degree (Direct Connection)"
        elif distance == 2:
            return "2nd Degree (Mutual Connection)"
        elif distance == 3:
            return "3rd Degree"
        elif distance > 3:
            return f"{distance}th Degree"
        else:
            return "Out of Network (Not Connected)"

    def to_dict(self) -> Dict[str, Any]:
        return {
            "start_id": self.start_id,
            "target_id": self.target_id,
            "path": self.path,
            "distance": self.distance,
            "degree_label": self.degree_label,
            "connected": self.distance > 0,
            "steps_log": self.steps_log
        }


def find_shortest_path(graph: Graph, start_id: int, target_id: int, record_steps: bool = True) -> BFSResult:
    """
    Executes Breadth-First Search to find the shortest chain of connections
    between start_id and target_id.

    Returns:
        BFSResult containing the reconstructed path, distance, degree label,
        and step-by-step queue transitions for educational inspection.
    """
    if not graph.has_vertex(start_id) or not graph.has_vertex(target_id):
        return BFSResult(start_id, target_id, None, -1, [{"error": "One or both users not found in network"}])

    if start_id == target_id:
        return BFSResult(start_id, target_id, [start_id], 0, [{"action": "Start and target are identical"}])

    queue = Queue()
    visited = set()
    parent: Dict[int, Optional[int]] = {}
    steps_log: List[Dict[str, Any]] = []

    # Initialize BFS
    queue.enqueue(start_id)
    visited.add(start_id)
    parent[start_id] = None

    if record_steps:
        steps_log.append({
            "step": 0,
            "action": "Initialize BFS",
            "enqueued": start_id,
            "current_queue": queue.to_list(),
            "visited_count": len(visited)
        })

    target_found = False
    step_counter = 1

    while not queue.is_empty():
        current = queue.dequeue()

        if current == target_id:
            target_found = True
            break

        neighbors = sorted(list(graph.get_neighbors(current)))
        for neighbor in neighbors:
            if neighbor not in visited:
                visited.add(neighbor)
                parent[neighbor] = current
                queue.enqueue(neighbor)

                if record_steps and len(steps_log) < 50:  # Cap trace log for UI performance
                    steps_log.append({
                        "step": step_counter,
                        "action": "Explore Edge",
                        "from_node": current,
                        "to_node": neighbor,
                        "current_queue": queue.to_list(),
                        "visited_count": len(visited)
                    })
                    step_counter += 1

                if neighbor == target_id:
                    target_found = True
                    break

        if target_found:
            break

    if not target_found:
        return BFSResult(start_id, target_id, None, -1, steps_log)

    # Reconstruct shortest path by backtracking parent pointers
    path = []
    curr: Optional[int] = target_id
    while curr is not None:
        path.append(curr)
        curr = parent.get(curr)

    path.reverse()  # Reorder from start_id -> target_id
    distance = len(path) - 1

    return BFSResult(start_id, target_id, path, distance, steps_log)


def get_connection_degree(graph: Graph, user_a: int, user_b: int) -> int:
    """
    Returns the integer degree of connection between two users:
      - 0: Same user
      - 1: 1st degree (direct connection)
      - 2: 2nd degree
      - 3: 3rd degree
      - -1: Disconnected / > max depth
    """
    if user_a == user_b:
        return 0
    if not graph.has_vertex(user_a) or not graph.has_vertex(user_b):
        return -1

    # Fast-path check for 1st degree
    if graph.has_edge(user_a, user_b):
        return 1

    result = find_shortest_path(graph, user_a, user_b, record_steps=False)
    return result.distance


def compute_network_degrees(graph: Graph, user_id: int, max_degree: int = 3) -> Dict[int, int]:
    """
    Runs multi-level BFS from user_id up to max_degree.
    Returns a dictionary mapping other_user_id -> degree.
    """
    if not graph.has_vertex(user_id):
        return {}

    queue = Queue()
    distances: Dict[int, int] = {user_id: 0}

    queue.enqueue((user_id, 0))

    while not queue.is_empty():
        current, dist = queue.dequeue()
        if dist >= max_degree:
            continue

        for neighbor in graph.get_neighbors(current):
            if neighbor not in distances:
                distances[neighbor] = dist + 1
                queue.enqueue((neighbor, dist + 1))

    # Remove self
    del distances[user_id]
    return distances
