export const EXAMPLES: { title: string; code: string }[] = [
  {
    title: 'Bubble sort',
    code: `nums = [5, 2, 8, 1, 9, 3]
n = len(nums)
for i in range(n):
    for j in range(n - i - 1):
        if nums[j] > nums[j + 1]:
            nums[j], nums[j + 1] = nums[j + 1], nums[j]
print("sorted:", nums)
`,
  },
  {
    title: 'Binary search',
    code: `def binary_search(a, target):
    lo = 0
    hi = len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        elif a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

data = [2, 5, 8, 12, 16, 23, 38, 56]
print("index of 23:", binary_search(data, 23))
`,
  },
  {
    title: 'Fibonacci (recursion)',
    code: `def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

print("fib(5) =", fib(5))
`,
  },
  {
    title: 'Two sum (dictionary)',
    code: `def two_sum(nums, target):
    seen = {}
    for i in range(len(nums)):
        need = target - nums[i]
        if need in seen:
            return [seen[need], i]
        seen[nums[i]] = i
    return []

nums = [2, 7, 11, 15]
print(two_sum(nums, 9))
`,
  },
  {
    title: 'Running total',
    code: `values = [3, 1, 4, 1, 5, 9]
prefix = []
total = 0
for v in values:
    total += v
    prefix.append(total)
print(prefix)
`,
  },
  {
    title: 'Stack: balanced brackets',
    code: `text = "(()[])"
stack = []
ok = True
for ch in text:
    if ch in "([":
        stack.append(ch)
    elif not stack:
        ok = False
        break
    else:
        top = stack.pop()
        if (top == "(" and ch != ")") or (top == "[" and ch != "]"):
            ok = False
            break
print("balanced" if ok and not stack else "not balanced")
`,
  },
]
