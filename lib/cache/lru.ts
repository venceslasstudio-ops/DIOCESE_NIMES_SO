interface Node<K, V> {
  key: K
  value: V
  prev: Node<K, V> | null
  next: Node<K, V> | null
}

export class LRU<K, V> {
  private capacity: number
  private map = new Map<K, Node<K, V>>()
  private head: Node<K, V>
  private tail: Node<K, V>

  constructor(capacity: number) {
    this.capacity = capacity
    this.head = {
      key: undefined as unknown as K,
      value: undefined as unknown as V,
      prev: null,
      next: null,
    }
    this.tail = {
      key: undefined as unknown as K,
      value: undefined as unknown as V,
      prev: null,
      next: null,
    }
    this.head.next = this.tail
    this.tail.prev = this.head
  }

  get(key: K): V | undefined {
    const node = this.map.get(key)
    if (!node) return undefined
    this.moveToHead(node)
    return node.value
  }

  set(key: K, value: V): void {
    const existing = this.map.get(key)
    if (existing) {
      existing.value = value
      this.moveToHead(existing)
      return
    }

    const node: Node<K, V> = { key, value, prev: null, next: null }
    this.map.set(key, node)
    this.addToHead(node)

    if (this.map.size > this.capacity) {
      const removed = this.removeTail()
      if (removed) this.map.delete(removed.key)
    }
  }

  has(key: K): boolean {
    return this.map.has(key)
  }

  delete(key: K): boolean {
    const node = this.map.get(key)
    if (!node) return false
    this.removeNode(node)
    this.map.delete(key)
    return true
  }

  clear(): void {
    this.map.clear()
    this.head.next = this.tail
    this.tail.prev = this.head
  }

  private addToHead(node: Node<K, V>): void {
    node.prev = this.head
    node.next = this.head.next
    if (this.head.next) this.head.next.prev = node
    this.head.next = node
  }

  private removeNode(node: Node<K, V>): void {
    if (node.prev) node.prev.next = node.next
    if (node.next) node.next.prev = node.prev
  }

  private moveToHead(node: Node<K, V>): void {
    this.removeNode(node)
    this.addToHead(node)
  }

  private removeTail(): Node<K, V> | null {
    const node = this.tail.prev
    if (!node || node === this.head) return null
    this.removeNode(node)
    return node
  }
}
