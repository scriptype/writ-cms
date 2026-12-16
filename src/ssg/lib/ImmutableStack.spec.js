const test = require('ava')
const ImmutableStack = require('./ImmutableStack')

test("ImmutableStack constructor / creates empty stack by default", t => {
    const stack = new ImmutableStack()
    t.is(stack.items.length, 0)
  })

test("ImmutableStack constructor / creates stack with initial items", t => {
    const items = [1, 2, 3]
    const stack = new ImmutableStack(items)
    t.deepEqual(stack.items, items)
  })

test("ImmutableStack push / adds item to empty stack", t => {
    const stack = new ImmutableStack()
    const newStack = stack.push(1)
    t.deepEqual(newStack.items, [1])
    t.not(newStack, stack)
  })

test("ImmutableStack push / adds item to existing stack", t => {
    const stack = new ImmutableStack([1, 2])
    const newStack = stack.push(3)
    t.deepEqual(newStack.items, [1, 2, 3])
    t.not(newStack, stack)
  })

test("ImmutableStack pop / removes last item from stack", t => {
    const stack = new ImmutableStack([1, 2, 3])
    const newStack = stack.pop()
    t.deepEqual(newStack.items, [1, 2])
    t.not(newStack, stack)
  })

test("ImmutableStack pop / handles empty stack", t => {
    const stack = new ImmutableStack()
    const newStack = stack.pop()
    t.deepEqual(newStack.items, [])
    t.not(newStack, stack)
  })

test("ImmutableStack peek / returns last item", t => {
    const stack = new ImmutableStack([1, 2, 3])
    t.is(stack.peek(), 3)
  })

test("ImmutableStack peek / returns undefined for empty stack", t => {
    const stack = new ImmutableStack()
    t.is(stack.peek(), undefined)
  })

test("ImmutableStack throwUntil / throws until matching item", t => {
    const stack = new ImmutableStack([1, 2, 3, 4])
    const newStack = stack.throwUntil(item => item === 2)
    t.deepEqual(newStack.items, [1, 2])
    t.not(newStack, stack)
  })

test("ImmutableStack throwUntil / throws until last matching item", t => {
    const stack = new ImmutableStack([1, 2, 3, 2, 4])
    const newStack = stack.throwUntil(item => item === 2)
    t.deepEqual(newStack.items, [1, 2, 3, 2])
    t.not(newStack, stack)
  })

test("ImmutableStack throwUntil / returns empty stack if no match", t => {
    const stack = new ImmutableStack([1, 2, 3])
    const newStack = stack.throwUntil(item => item === 4)
    t.deepEqual(newStack.items, [])
    t.not(newStack, stack)
  })

test("ImmutableStack serialize / serializes with key", t => {
    const items = [
      { key: 'a', value: 1 },
      { key: 'b', value: 2 }
    ]
    const stack = new ImmutableStack(items)
    const result = stack.serialize('key')
    t.deepEqual(result, {
      a: { key: 'a', value: 1, depth: 0 },
      b: { key: 'b', value: 2, depth: 1 }
    })
  })

test("ImmutableStack serialize / handles empty stack", t => {
    const stack = new ImmutableStack()
    const result = stack.serialize('key')
    t.deepEqual(result, {})
  })
