import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as conversation } from '@kimen/react-native/theme/onmars/ki-conversation';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { tokens as message } from '@kimen/react-native/theme/onmars/ki-message';

export const messageGroups = [button, conversation, message];
export const markdownGroups = [...messageGroups, markdown, checkbox, link];
