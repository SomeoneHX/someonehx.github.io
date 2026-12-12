<template>
  <div class="blog">
    <div class="container section">
      <div class="blog__header">
        <template v-if="filterLabel">
          <h1 class="blog__title">
            <VIcon icon="mdi:tag-outline" width="22" class="blog__title-icon" />
            {{ filterLabel }}
          </h1>
          <button class="blog__clear" @click="goBack">
            <VIcon icon="mdi:arrow-left" width="14" class="blog__clear-icon" />
            返回
          </button>
        </template>
        <template v-else>
          <h1 class="blog__title">
            <VIcon icon="mdi:post-outline" width="22" class="blog__title-icon" />
            文章
          </h1>
        </template>
      </div>

      <div v-if="filteredArticles.length" class="grid-2">
        <ArticleCard
          v-for="article in filteredArticles"
          :key="article.slug"
          :article="article"
          @tagClick="goToTag"
        />
      </div>
      <p v-else class="blog__empty">暂无文章</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ArticleCard from '@/components/ArticleCard.vue'
import data from '@/generated/content.json'

const route = useRoute()
const router = useRouter()

function goToTag(tag: string): void {
  router.push(`/tags/${tag}/`)
}

function goBack(): void {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/tags/')
  }
}

const filterLabel = computed(() => {
  const tag = route.params.tag as string | undefined
  if (tag) return `标签: ${tag}`
  return ''
})

/* 全量视图：置顶优先（稳定排序，保留时间倒序的相对顺序）；
   标签筛选视图：保持时间倒序、不做置顶 */
const filteredArticles = computed(() => {
  const tag = route.params.tag as string | undefined
  if (tag && data.tagsIndex[tag]) {
    const slugs = new Set(data.tagsIndex[tag])
    return data.articles.filter(a => slugs.has(a.slug))
  }
  return [...data.articles].sort((a, b) => Number(b.pinned) - Number(a.pinned))
})
</script>

<style scoped>
.blog__header {
  margin-bottom: var(--space-xl);
}

.blog__title {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: var(--text-2xl);
  font-weight: 700;
}

.blog__title-icon {
  flex-shrink: 0;
  color: var(--color-accent);
}

.blog__clear {
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font: inherit;
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  margin-top: var(--space-sm);
  font-size: var(--text-sm);
  color: var(--color-gray-500);
  transition: color var(--transition-fast);
}

.blog__clear:hover {
  color: var(--color-accent);
}

.blog__clear-icon {
  flex-shrink: 0;
}

.blog__empty {
  color: var(--color-gray-400);
  font-size: var(--text-sm);
}
</style>
