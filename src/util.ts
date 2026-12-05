// キーごとにまとめる(例: 手順をレシピごとに分ける)
export const groupBy = <T>(list: T[], key: (x: T) => string) => {
    const map = new Map<string, T[]>()
    for (const x of list) {
        const k = key(x)
        map.set(k, [...(map.get(k) ?? []), x])
    }
    return map
}
