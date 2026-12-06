import { KiImage } from '@kimen/react-native/ki-image';
import { useCallback, useState } from 'react';
import { FlatList, View } from 'react-native';
import type { FlatListProps } from 'react-native';

const rowExtent = 160;
const photos = [
  { id: 'map', src: 'https://example.test/map.png', alt: 'Map' },
  { id: 'portrait', src: 'https://example.test/portrait.png', alt: 'Portrait' },
];

type ViewabilityHandler = NonNullable<
  FlatListProps<(typeof photos)[number]>['onViewableItemsChanged']
>;

const viewabilityConfig = { itemVisiblePercentThreshold: 1 };

export function ViewportImages() {
  const [requested, setRequested] = useState<ReadonlySet<string>>(() => new Set());
  const onViewableItemsChanged = useCallback<ViewabilityHandler>(({ viewableItems }) => {
    setRequested((ids) => new Set([...ids, ...viewableItems.map(({ key }) => key)]));
  }, []);
  return (
    <FlatList
      testID="image-viewport"
      data={photos}
      keyExtractor={({ id }) => id}
      getItemLayout={(_, index) => ({ length: rowExtent, offset: rowExtent * index, index })}
      viewabilityConfig={viewabilityConfig}
      onViewableItemsChanged={onViewableItemsChanged}
      renderItem={({ item }) => (
        <View style={{ width: rowExtent, height: rowExtent }}>
          {requested.has(item.id) && (
            <KiImage src={item.src} alt={item.alt} fit="contain" ratio="1:1" />
          )}
        </View>
      )}
    />
  );
}
