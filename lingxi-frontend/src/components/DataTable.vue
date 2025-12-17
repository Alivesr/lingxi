<template>
  <div class="data-table-container">
    <h2>{{ title }}</h2>
    <table ref="dataTableRef">
      <thead>
        <tr>
          <th v-for="header in headers" :key="header">{{ header }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, index) in data" :key="index">
          <td v-for="(value, key) in row" :key="key">{{ value }}</td>
        </tr>
      </tbody>
    </table>
    <div class="status-panel">
        <p>Total Rows: {{ data.length }}</p>
        <p>Last Updated: {{ lastUpdated }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUpdated } from 'vue';

interface Props {
  title: string;
  headers: string[];
  data: Record<string, any>[];
}

const props = defineProps<Props>();

const dataTableRef = ref<HTMLTableElement | null>(null);
const lastUpdated = ref(new Date().toLocaleTimeString());

/**
 * This function is designed to demonstrate a performance issue.
 * It contains a DOM query inside a loop, which is inefficient.
 * The code analysis tool should flag this.
 */
function highlightRows() {
  if (!dataTableRef.value) return;

  const rows = props.data;
  for (let i = 0; i < rows.length; i++) {
    // Inefficient DOM query inside a loop (line 45)
    const rowElement = dataTableRef.value.querySelector(`tbody tr:nth-child(${i + 1})`);
    if (rowElement) {
      // Apply some style based on data, for example
      if (rows[i].status === 'active') {
        (rowElement as HTMLElement).style.backgroundColor = '#e6f7ff';
      }
    }
  }
}

onMounted(() => {
    highlightRows();
});

onUpdated(() => {
    lastUpdated.value = new Date().toLocaleTimeString();
    highlightRows();
})

</script>

<style scoped>
.data-table-container {
  font-family: sans-serif;
  border: 1px solid #ccc;
  border-radius: 8px;
  padding: 16px;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  border: 1px solid #ddd;
  padding: 8px;
  text-align: left;
}

thead {
  background-color: #f2f2f2;
}

.status-panel {
    margin-top: 16px;
    color: #555;
}
</style>
