import { router, useLocalSearchParams } from 'expo-router';

/**
 * A list filter that lives in the route, so other screens can open a list on a tab:
 * router.navigate({ pathname: '/food/orders', params: { status: 'preparing' } }).
 * Returns [value, setValue]; `allowed` limits it to known values (anything else = fallback).
 */
export function useFilterParam(name, allowed, fallback = null) {
    const params = useLocalSearchParams();
    const raw = params[name];
    const value = allowed.includes(raw) ? raw : fallback;
    const setValue = (next) => router.setParams({ [name]: next === fallback || next === null ? undefined : next });
    return [value, setValue];
}
